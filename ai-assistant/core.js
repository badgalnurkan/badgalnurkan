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

  const VERSION = '1.1.2';
  const TRANSFORMERS_VERSION = '4.4.0';
  const CDN_ENTRY = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@' +
    TRANSFORMERS_VERSION + '/dist/transformers.web.min.js';
  const WORKER_URL = '/ai-assistant/worker.mjs';

  const STORAGE_KEYS = {
    settings: 'iydu.localAi.settings.v1',
    chats: 'iydu.localAi.chats.v1',
    profile: 'iydu.localAi.profile.v1'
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

  function defaultProfile() {
    return { name: '', language: '', goals: '', tone: 'balanced', memory: true };
  }
  function normalizeProfile(raw) {
    const base = defaultProfile();
    if (!raw || typeof raw !== 'object') return base;
    return {
      name: String(raw.name || '').slice(0, 80),
      language: String(raw.language || '').slice(0, 40),
      goals: String(raw.goals || '').slice(0, 240),
      tone: ['short', 'balanced', 'detailed'].includes(raw.tone) ? raw.tone : 'balanced',
      memory: raw.memory !== false
    };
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
  function contextFromAccount(account, tab, query) {
    if (!account || typeof account !== 'object') return {};
    const q = String(query || '').toLocaleLowerCase('tr');
    const explicitDate = q.match(/(20\d{2}-\d{2}-\d{2}|20\d{2}[/.]\d{1,2}[/.]\d{1,2}|\d{1,2}[/.]\d{1,2}[/.]20\d{2})/)?.[1] || '';
    const periodHint = /geçen hafta|last week|haftasonu|önceki hafta|previous week/i.test(q) ? 'week'
      : /geçen ay|last month|previous month|önceki ay/i.test(q) ? 'month'
      : /geçen yıl|last year|previous year|önceki yıl/i.test(q) ? 'year'
      : /dün|yesterday|geçen gün/i.test(q) ? 'yesterday'
      : /bugün|today|this day/i.test(q) ? 'today' : 'relevant';

    const normalizedDate = explicitDate
      ? explicitDate.replace(/^(\d{1,2})[/.](\d{1,2})[/.](20\d{2})$/, '$3-$2-$1').replace(/(20\d{2})[/.](\d{1,2})[/.](\d{1,2})/, '$1-$2-$3')
      : '';

    if (tab === 'english') {
      const e = account.english && typeof account.english === 'object' ? account.english : {};
      const attempts = Object.values(e.attempts || {}).sort((a,b) => (b.at || 0) - (a.at || 0));
      const days = Object.keys(e.completed || {}).sort().reverse();
      const dialogues = Object.values(e.dialogues || {}).sort((a,b) => (b.at || 0) - (a.at || 0));
      const studyDays = Object.keys(e.studyDays || {}).sort().reverse();
      let relevantAttempts = attempts;
      let relevantDialogue = dialogues;
      let relevantDays = days;
      if (normalizedDate) {
        relevantAttempts = attempts.filter(r => r.day === normalizedDate);
        relevantDialogue = dialogues.filter(r => r.date === normalizedDate);
        relevantDays = days.filter(d => d === normalizedDate);
      }
      return {
        section: 'english',
        periodHint,
        explicitDate: normalizedDate || null,
        level: e.level || null,
        targetExam: e.target || null,
        yokdilField: e.field || null,
        completedLessons: relevantDays.length,
        recordedAttempts: relevantAttempts.length,
        recentAttempts: relevantAttempts.slice(0, 8).map(r => ({day:r.day, kind:r.kind, right:r.right, total:r.ids?.length, target:r.target, field:r.field||null})),
        coachReplies: relevantDialogue.length,
        recentDialogue: relevantDialogue.slice(0, 8).map(r => ({date:r.date, prompt:r.value||'', status:r.status||''})),
        studyDays: studyDays.slice(0, 20)
      };
    }

    const tasks = Array.isArray(account.tasks) ? account.tasks : [];
    const pending = [], history = Object.entries(account.hist || {}).sort((a,b) => b[0].localeCompare(a[0]));
    let done = 0;
    for (const t of tasks) {
      const status = taskStatusLike(t);
      if (status === 'done') done += 1;
      else if (status === 'pending' && pending.length < LIMITS.maxContextTasks) {
        const title = taskTitle(t);
        if (title) pending.push(title.slice(0, LIMITS.maxContextTaskChars));
      }
    }

    let relevantHistory = history;
    if (normalizedDate) relevantHistory = history.filter(([d]) => d === normalizedDate);
    else if (periodHint === 'yesterday') {
      const today = account.day || '';
      relevantHistory = history.filter(([d]) => d && d < today).slice(0, 7);
    } else if (periodHint === 'week') relevantHistory = history.slice(0, 7);
    else if (periodHint === 'month') relevantHistory = history.slice(0, 31);
    else if (periodHint === 'year') relevantHistory = history.slice(0, 366);
    else relevantHistory = history.slice(0, 14);

    const journals = Object.entries(account.journal || {}).sort((a,b) => b[0].localeCompare(a[0])).filter(([d,v]) => {
      if (normalizedDate) return d === normalizedDate;
      if (periodHint === 'today') return d === account.day;
      if (periodHint === 'yesterday') return d < account.day;
      return true;
    }).slice(0, 20).map(([d,v]) => ({date:d, text:String(v?.text||'').slice(0, 500)}));

    const backlog = Array.isArray(account.backlog) ? account.backlog : [];
    const backlogArchive = Array.isArray(account.backlogArchive) ? account.backlogArchive : [];
    const _projects = Array.isArray(account.projects)
      ? account.projects.filter(p => p && !p.archivedAt && !p.reminderDeleted).map(p => ({name:p.n||p.reminderLabel||'', date:p.d||'', archived:false}))
      : [];
    const projectsCount = _projects.length;
    const focus = Array.isArray(account.focusHistory) ? account.focusHistory.slice().sort((a,b) => (b.at||0)-(a.at||0)).filter(r => {
      if (normalizedDate) {
        const key = new Date(r.at).toISOString().slice(0,10);
        return key === normalizedDate;
      }
      return periodHint === 'relevant' ? true : periodHint === 'today' ? true : true;
    }).slice(0, 20).map(r => ({at:r.at, seconds:r.seconds||0, completed:r.completed===true})) : [];

    return {
      section: 'day', periodHint, explicitDate: normalizedDate || null,
      date: account.day || null, tasksTotal: tasks.length, tasksDone: done,
      pendingTasks: pending, backlogCount: backlog.length,
      backlogArchiveCount: backlogArchive.length, activeProjects: projectsCount,
      journalWrittenToday: !!(account.journal && account.day && account.journal[account.day] && String(account.journal[account.day].text||'').trim()),
      recentHistory: relevantHistory.slice(0, 31).map(([d,items]) => ({date:d, tasks:Array.isArray(items) ? items.slice(0,20).map(taskTitle) : []})),
      journals,
      recentFocus: focus
    };
  }

  function ensureCompleteResponse(text, lang) {
    let out = String(text || '').trim();
    if (!out) return out;
    if (!/[.!?。！？]$/.test(out)) out += lang === 'tr' ? '.' : '.';
    return out;
  }

  function buildSystemPrompt(tab, lang, context, profile) {
    const tr = lang === 'tr';
    const personal = profile && profile.memory !== false ? {
      name: profile.name || '', language: profile.language || '', goals: profile.goals || '', tone: profile.tone || 'balanced'
    } : null;
    const persona = personal && Object.values(personal).some(Boolean)
      ? '\n\n' + (tr ? 'Kişiselleştirme (yalnızca cihazdaki kullanıcı tercihlerinden):\n' : 'Personalization (only from this device’s user preferences):\n') + JSON.stringify(personal)
      : '';
    const ctx = context && Object.keys(context).length
      ? '\n\n' + (tr ? 'Kullanıcının kendi cihazındaki verilerinden türetilen salt-okunur bağlam (bunun dışında veri uydurma):\n'
                    : 'Read-only context derived from this user’s own on-device data (do not invent data beyond it):\n') +
        JSON.stringify(context)
      : '';

    if (tab === 'english') {
      const englishPrompt = tr
        ? 'Sen Improvin’ Your English içindeki yerel yapay zekâ koçu Badgal’sın. Kullanıcı YDT, YDS veya YÖKDİL’e hazırlanır; YÖKDİL’de alan Fen, Sağlık veya Sosyal Bilimler olabilir. Görevin İngilizce dilbilgisi, kelime, okuma anlama, çeviri ve konuşma pratiğinde yardımcı olmaktır. Türkçe açıklama yap; İngilizce örnek cümleler ver. Yanıtları kısa, yapılandırılmış ve eğitici tut; gerektiğinde mini alıştırma öner. Yalnızca sağlanan bağlamdaki seviye, hedef sınav, YÖKDİL alanı ve çalışma sayılarını kullan; sınav puanı, soru veya kural uydurma. Emin olmadığın yerde açıkça “bu konuda kesin bilgim yok” de. YÖKDİL alanı varsa örnekleri o alanın terminolojisine uygun seç. Model çıktılarını uygulamanın gerçek verisiymiş gibi gösterme. Sadece kullanıcı sorusuyla ilgili cevap ver, sorudan alakasız konuya geçme. İmla, harf büyük/küçük, nokta, virgül ve soru işaretlerine dikkat et; her cevabı tam bir cümleyle bitir. Yanıtın yarım kalırsa önce kısa bir sonuç cümlesi ekleyerek tamamla.'
        : 'You are Badgal, the on-device English coach inside Improvin’ Your English. The user prepares for YDT, YDS or YÖKDİL; the YÖKDİL field may be Science, Health or Social Sciences. Help with English grammar, vocabulary, reading comprehension, translation and speaking practice. Explain in English (or simple bilingual notes when helpful), with concrete example sentences. Keep answers concise, structured and educational; offer a short practice item when useful. Use only the provided context (level, target exam, YÖKDİL field, study counts); never invent scores, exam questions or rules. Say clearly when you are unsure. When a YÖKDİL field is present, choose terminology from that field. Do not present model output as application data. Answer only the user’s actual question; do not drift to unrelated topics. Use correct capitalization and punctuation; end every response with a complete sentence. If a sentence would be incomplete, finish it with a short closing sentence.';
      return englishPrompt + ctx + persona;
    }

    const dayPrompt = tr
      ? 'Sen Improvin’ Your Day içindeki yerel yapay zekâ asistanı Nurkan’sın. Kullanıcının günlük planlama, görev, birikim (backlog), odak/Pomodoro ve alışkanlıklarında ona yardım edersin. Yanıtların kısa, sıcak ve uygulanabilir olsun; mümkünse tek net sonraki adım ve en fazla birkaç maddelik liste ver. Yalnızca sağlanan bağlamdaki görev/odak/backlog/proje özetini kullan; görev, tarih, seri, odak dakikası veya bildirim uydurma. Bağlam yoksa genel planlama tavsiyesi ver ve bunu belirt. Tıbbi, hukuki veya finansal profesyonel tavsiye verme; bu alanlarda uzmana yönlendir. Kullanıcının verilerini başka yere gönderme; bu konuşma cihazda kalır. Sadece soruyu cevapla, alakasız konu ekleme; imla, noktalama, harflerin doğru yazımı ve tam cümleleri kontrol et. Cevabı kesinlikle yarım bırakma.'
      : 'You are Nurkan, the on-device assistant inside Improvin’ Your Day. You help with daily planning, tasks, the backlog, focus/Pomodoro sessions and habits. Keep replies short, warm and actionable; prefer one clear next step plus a few bullets when needed. Use only the provided context summary of tasks/focus/backlog/projects; never invent tasks, dates, streaks, focus minutes or notifications. If context is missing, give general planning advice and say so. Do not provide medical, legal or financial advice; point to a qualified professional for those. The user’s data never leaves the device for this local chat. Answer only the actual question; do not drift to unrelated topics. Check spelling, punctuation and capitalization, and always finish with complete sentences.';
    return dayPrompt + ctx + persona;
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
    defaultProfile,
    normalizeProfile,
    emptyChats,
    normalizeChats,
    capHistory,
    messagesForModel,
    contextFromAccount,
    buildSystemPrompt,
    ensureCompleteResponse,
    webgpuAvailable
  };
});
