'use strict';
/*
 * Improvin' — on-device AI assistant core (v1.5.4 beta).
 * Pure, DOM-free state/prompt/history helpers. The Web Worker and the UI
 * live in worker.mjs and ui.js. This module never writes to the user's
 * existing account/document stores; it only derives read-only context.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.IYLocalAICore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const VERSION = '1.1.1';
  const TRANSFORMERS_VERSION = '4.4.0';
  const CDN_ENTRY = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@' +
    TRANSFORMERS_VERSION + '/dist/transformers.web.min.js';
  const WORKER_URL = '/ai-assistant/worker.mjs';

  const STORAGE_KEYS = {
    settings: 'iydu.localAi.settings.v1',
    chats: 'iydu.localAi.chats.v1'
  };

  // Order matches the product request (Gemma first, Qwen second). Qwen is the
  // default because its q4f16 text subset is much smaller for a first run.
  const MODELS = [
    {
      id: 'gemma',
      label: 'Gemma 4 E2B',
      hf: 'onnx-community/gemma-4-E2B-it-ONNX',
      dtype: 'q4f16',
      device: 'webgpu',
      // Conservative text-path estimate. The HF repo also contains audio and
      // vision encoders; the real byte total is reported by progress events.
      approxMB: 5200,
      approxLabel: { tr: '~3–5 GB (metin alt kümesi; ilerleme kesin boyutu gösterir)', en: '~3–5 GB (text subset; progress shows exact size)' }
    },
    {
      id: 'qwen',
      label: 'Qwen3.5 2B',
      hf: 'onnx-community/Qwen3.5-2B-ONNX',
      dtype: 'q4f16',
      device: 'webgpu',
      approxMB: 1400,
      approxLabel: { tr: '~1.4 GB (q4f16 decoder + embedding)', en: '~1.4 GB (q4f16 decoder + embedding)' }
    },
    {
      id: 'qwen-06',
      label: 'Qwen3 0.6B',
      hf: 'onnx-community/Qwen3-0.6B-ONNX',
      dtype: 'q4f16',
      device: 'webgpu',
      approxMB: 930,
      approxLabel: { tr: '~930 MB (ONNX 4-bit)', en: '~930 MB (ONNX 4-bit)' },
      thinking: true
    }
  ];
  const DEFAULT_MODEL_ID = 'qwen';

  const LIMITS = {
    maxMessagesPerTab: 40,
    maxMessageChars: 4000,
    maxContextTasks: 5,
    maxContextTaskChars: 120,
    maxNewTokens: 320
  };

  const TABS = ['day', 'english'];

  function getModel(id) {
    return MODELS.find(m => m.id === id) || MODELS.find(m => m.id === DEFAULT_MODEL_ID) || MODELS[0];
  }

  function formatMB(mb) {
    const n = Number(mb);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n >= 1024) return (n / 1024).toFixed(n >= 10240 ? 0 : 1) + ' GB';
    return Math.round(n) + ' MB';
  }

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n >= 1024 * 1024 * 1024) return (n / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    return Math.round(n / 1024) + ' KB';
  }

  function defaultSettings() {
    return { version: 1, modelId: DEFAULT_MODEL_ID, context: true, consent: {} };
  }

  function normalizeSettings(raw) {
    const base = defaultSettings();
    if (!raw || typeof raw !== 'object') return base;
    const out = {
      version: 1,
      modelId: MODELS.some(m => m.id === raw.modelId) ? raw.modelId : DEFAULT_MODEL_ID,
      context: raw.context !== false,
      consent: {}
    };
    if (raw.consent && typeof raw.consent === 'object') {
      for (const [id, value] of Object.entries(raw.consent)) {
        if (MODELS.some(m => m.id === id) && value && typeof value === 'object' && Number.isFinite(value.at)) {
          out.consent[id] = { at: value.at, version: String(value.version || VERSION) };
        }
      }
    }
    return out;
  }

  function hasConsent(settings, modelId) {
    return !!(settings && settings.consent && settings.consent[modelId] && settings.consent[modelId].at);
  }

  function emptyChats() {
    return { day: [], english: [] };
  }

  function normalizeChats(raw) {
    const out = emptyChats();
    if (!raw || typeof raw !== 'object') return out;
    for (const tab of TABS) {
      const list = Array.isArray(raw[tab]) ? raw[tab] : [];
      out[tab] = list
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-LIMITS.maxMessagesPerTab)
        .map(m => ({
          role: m.role,
          content: String(m.content).slice(0, LIMITS.maxMessageChars),
          at: Number.isFinite(m.at) ? m.at : Date.now()
        }));
    }
    return out;
  }

  function capHistory(messages) {
    const list = Array.isArray(messages) ? messages : [];
    return list.slice(-LIMITS.maxMessagesPerTab);
  }

  // Map stored chat to the chat-template message shape. Empty/streaming
  // placeholders are dropped so a failed stream never poisons the prompt.
  function messagesForModel(history) {
    return capHistory(history)
      .filter(m => m && !m.streaming && String(m.content || '').trim())
      .map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content) }));
  }

  function taskStatusLike(t) {
    if (!t || typeof t !== 'object') return 'pending';
    if (t.s === 'done' || t.done === true) return 'done';
    if (t.s === 'miss') return 'miss';
    return 'pending';
  }

  function taskTitle(t) {
    return String(typeof t === 'string' ? t : (t && (t.t || t.text || t.title)) || '').trim();
  }

  // Read-only, JSON-safe snapshot. It only reads the existing account object;
  // it never mutates it and never includes passwords, tokens or email.
  function contextFromAccount(account, tab) {
    if (!account || typeof account !== 'object') return {};
    if (tab === 'english') {
      const e = account.english && typeof account.english === 'object' ? account.english : {};
      return {
        section: 'english',
        level: e.level || null,
        targetExam: e.target || null,
        yokdilField: e.field || null,
        completedLessons: Object.keys(e.completed || {}).length,
        recordedAttempts: Object.keys(e.attempts || {}).length,
        coachReplies: Object.keys(e.dialogues || {}).length,
        activeStudyDays: Object.keys(e.studyDays || {}).length
      };
    }
    const tasks = Array.isArray(account.tasks) ? account.tasks : [];
    const pending = [];
    let done = 0;
    for (const t of tasks) {
      const status = taskStatusLike(t);
      if (status === 'done') done += 1;
      else if (status === 'pending' && pending.length < LIMITS.maxContextTasks) {
        const title = taskTitle(t);
        if (title) pending.push(title.slice(0, LIMITS.maxContextTaskChars));
      }
    }
    const backlog = Array.isArray(account.backlog) ? account.backlog : [];
    const projects = Array.isArray(account.projects)
      ? account.projects.filter(p => p && !p.archivedAt && !p.reminderDeleted).length
      : 0;
    const journalToday = !!(account.journal && account.day && account.journal[account.day] &&
      String(account.journal[account.day].text || '').trim());
    return {
      section: 'day',
      date: account.day || null,
      tasksTotal: tasks.length,
      tasksDone: done,
      pendingTasks: pending,
      backlogCount: backlog.length,
      activeProjects: projects,
      journalWrittenToday: journalToday
    };
  }

  function buildSystemPrompt(tab, lang, context) {
    const tr = lang === 'tr';
    const ctx = context && Object.keys(context).length
      ? '\n\n' + (tr ? 'Kullanıcının kendi cihazındaki verilerinden türetilen salt-okunur bağlam (bunun dışında veri uydurma):\n'
                    : 'Read-only context derived from this user’s own on-device data (do not invent data beyond it):\n') +
        JSON.stringify(context)
      : '';

    if (tab === 'english') {
      return (tr
        ? 'Sen Improvin’ Your English içindeki yerel yapay zekâ koçu Badgal’sın. Kullanıcı YDT, YDS veya YÖKDİL’e hazırlanır; YÖKDİL’de alan Fen, Sağlık veya Sosyal Bilimler olabilir. ' +
          'Görevin İngilizce dilbilgisi, kelime, okuma anlama, çeviri ve konuşma pratiğinde yardımcı olmaktır. ' +
          'Türkçe açıklama yap; İngilizce örnek cümleler ver. Yanıtları kısa, yapılandırılmış ve eğitici tut; gerektiğinde mini alıştırma öner. ' +
          'Yalnızca sağlanan bağlamdaki seviye, hedef sınav, YÖKDİL alanı ve çalışma sayılarını kullan; sınav puanı, soru veya kural uydurma. Emin olmadığın yerde açıkça "bu konuda kesin bilgim yok" de. ' +
          'YÖKDİL alanı varsa örnekleri o alanın terminolojisine uygun seç. Model çıktılarını uygulamanın gerçek verisiymiş gibi gösterme.'
        : 'You are Badgal, the on-device English coach inside Improvin’ Your English. The user prepares for YDT, YDS or YÖKDİL; the YÖKDİL field may be Science, Health or Social Sciences. ' +
          'Help with English grammar, vocabulary, reading comprehension, translation and speaking practice. Explain in English (or simple bilingual notes when helpful), with concrete example sentences. ' +
          'Keep answers concise, structured and educational; offer a short practice item when useful. Use only the provided context (level, target exam, YÖKDİL field, study counts); never invent scores, exam questions or rules. Say clearly when you are unsure. ' +
          'When a YÖKDİL field is present, choose terminology from that field. Do not present model output as application data.') + ctx;
    }

    return (tr
      ? 'Sen Improvin’ Your Day içindeki yerel yapay zekâ asistanı Nurkan’sın. Kullanıcının günlük planlama, görev, birikim (backlog), odak/Pomodoro ve alışkanlıklarında ona yardım edersin. ' +
        'Yanıtların kısa, sıcak ve uygulanabilir olsun; mümkünse tek net sonraki adım ve en fazla birkaç maddelik liste ver. ' +
        'Yalnızca sağlanan bağlamdaki görev/odak/backlog/proje özetini kullan; görev, tarih, seri, odak dakikası veya bildirim uydurma. Bağlam yoksa genel planlama tavsiyesi ver ve bunu belirt. ' +
        'Tıbbi, hukuki veya finansal profesyonel tavsiye verme; bu alanlarda uzmana yönlendir. Kullanıcının verilerini başka yere gönderme; bu konuşma cihazda kalır.'
      : 'You are Nurkan, the on-device assistant inside Improvin’ Your Day. You help with daily planning, tasks, the backlog, focus/Pomodoro sessions and habits. ' +
        'Keep replies short, warm and actionable; prefer one clear next step plus a few bullets when needed. ' +
        'Use only the provided context summary of tasks/focus/backlog/projects; never invent tasks, dates, streaks, focus minutes or notifications. If context is missing, give general planning advice and say so. ' +
        'Do not provide medical, legal or financial advice; point to a qualified professional for those. The user’s data never leaves the device for this local chat.') + ctx;
  }

  // Runtime WebGPU check. Accepts a navigator-like object so it is testable.
  async function webgpuAvailable(nav) {
    try {
      const n = nav || (typeof navigator !== 'undefined' ? navigator : null);
      if (!n || !n.gpu || typeof n.gpu.requestAdapter !== 'function') return false;
      const adapter = await n.gpu.requestAdapter();
      return !!adapter;
    } catch (_) {
      return false;
    }
  }

  return {
    VERSION,
    TRANSFORMERS_VERSION,
    CDN_ENTRY,
    WORKER_URL,
    STORAGE_KEYS,
    MODELS,
    DEFAULT_MODEL_ID,
    LIMITS,
    TABS,
    getModel,
    formatMB,
    formatBytes,
    defaultSettings,
    normalizeSettings,
    hasConsent,
    emptyChats,
    normalizeChats,
    capHistory,
    messagesForModel,
    contextFromAccount,
    buildSystemPrompt,
    webgpuAvailable
  };
});
