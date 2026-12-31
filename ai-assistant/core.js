'use strict';
/*
 * Improvin' — on-device AI assistant core (v1.1.3).
 * Pure, DOM-free state/prompt/history helpers. The Web Worker and the UI
 * live in worker.mjs and ui.js. This module never writes to the user's
 * existing account/document stores; it only derives read-only context.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.IYLocalAICore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const VERSION = '1.1.3';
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
    maxModelMessages: 12,
    maxNewTokens: 640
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
    return { version: 1, modelId: DEFAULT_MODEL_ID, context: true, speed: 'medium', consent: {} };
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
      speed: raw.speed === 'min' ? 'min' : 'medium',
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

  // Deterministic question analysis, so a small on-device model gets a short
  // instruction and only the records that the question is actually about.
  // \b is ASCII-only in JS, so words are split on Unicode letters instead.
  function words(text) {
    return String(text || '').toLocaleLowerCase('tr').match(/[\p{L}\p{N}]+/gu) || [];
  }
  const TR_WORDS = new Set('ne nedir nasil neden niye bugun yarin dun gorev gorevim gorevlerim merhaba selam kac hangi bana benim lutfen var yok mi mu ve ile icin bir bu su ver yap yapayim anlat acikla cevir plan hedefim'.split(' '));
  const EN_WORDS = new Set('what how why which who when where the a an please explain translate difference between meaning should can could is are do does did my me i you of to in for with hi hello tell give'.split(' '));
  function detectQuestionLang(text, fallback) {
    let tr = 0, en = 0;
    // English lowercasing here: Turkish rules would turn "IS" into "ıs".
    for (const w of String(text || '').replace(/İ/g, 'i').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []) {
      if (/[çğıöşü]/.test(w) || TR_WORDS.has(w)) tr += 1;
      else if (EN_WORDS.has(w)) en += 1;
    }
    if (tr === en) return fallback === 'tr' ? 'tr' : 'en';
    return tr > en ? 'tr' : 'en';
  }

  function classifyIntent(tab, text) {
    // Lowercase with English rules too: Turkish rules turn "I" into "ı".
    const list = String(text || '').replace(/İ/g, 'i').toLowerCase().match(/[\p{L}\p{N}]+/gu) || words(text);
    if (!list.length) return 'general';
    const has = (...stems) => list.some(w => stems.some(x => x.endsWith('*') ? w.startsWith(x.slice(0, -1)) : w === x));
    const joined = ' ' + list.join(' ') + ' ';
    const phrase = (...items) => items.some(x => joined.includes(' ' + x));
    if (list.length <= 4 && has('merhaba', 'selam', 'hey', 'hi', 'hello', 'günaydın', 'naber', 'nasılsın') && !has('görev*', 'plan*', 'task*')) return 'greeting';
    if (tab === 'english') {
      if (has('çevir*', 'translat*', 'türkçesi', 'ingilizcesi', 'tercüme')) return 'translate';
      if (has('fark*', 'difference*', 'versus', 'vs')) return 'compare';
      if (has('tense*', 'dilbilgisi', 'gramer', 'grammar', 'clause*', 'passive', 'edilgen', 'conditional*', 'modal*', 'article*', 'preposition*', 'gerund*', 'infinitive*') || phrase('present perfect', 'past simple')) return 'grammar';
      if (has('kelime*', 'vocab*', 'synonym*', 'phrasal', 'anlam*', 'mean', 'means', 'meaning', 'eşanlam*') || phrase('ne demek', 'eş anlam')) return 'vocab';
      if (has('yds', 'ydt', 'yökdil', 'sınav*', 'exam*', 'strateji*', 'strategy', 'seviyem', 'hedefim', 'level')) return 'exam';
      return 'general';
    }
    if (has('geçen', 'dün', 'dünkü', 'yesterday', 'geçmiş*', 'önceki', 'previous') || phrase('last week', 'last month', 'last year') || /\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/.test(String(text))) return 'history';
    if (has('odak*', 'focus*', 'pomodoro*', 'konsantr*', 'dikkat*', 'ertele*', 'procrastinat*', 'motivasyon*', 'motivation')) return 'focus';
    const records = has('görev*', 'task*', 'birik*', 'backlog', 'proje*', 'project*', 'günlüğ*', 'günlük', 'journal');
    if (records && (has('kaç', 'toplam*', 'yüzde*', 'percent*', 'kalan', 'kaldı') || phrase('how many', 'ne kadar'))) return 'stats';
    if (has('plan*', 'öncelik*', 'prioriti*', 'priority', 'sırala*', 'düzenle*', 'schedule', 'organize') || phrase('ne yap', 'what should i do', 'what to do')) return 'plan';
    if (records || has('bugün*', 'today', 'yarın*', 'tomorrow')) return 'records';
    return 'general';
  }

  // Send only what the question needs. General questions carry no user records.
  function contextForQuestion(account, tab, text, enabled) {
    if (enabled === false) return {};
    const intent = classifyIntent(tab, text);
    if (intent === 'greeting') return {};
    const full = contextFromAccount(account, tab, text);
    if (!Object.keys(full).length) return {};
    if (tab === 'english') {
      if (intent === 'exam') return full;
      const own = /(benim|kayıt|ilerleme|zayıf|yanlışlarım|bugün|dün|hatalarım|\bmy\b|progress|weak)/i.test(String(text));
      return own ? full : { section: 'english', level: full.level, targetExam: full.targetExam, yokdilField: full.yokdilField };
    }
    if (intent === 'general') return {};
    const q = words(text).join(' ');
    const out = { section: 'day', date: full.date, periodHint: full.periodHint, explicitDate: full.explicitDate,
      tasksTotal: full.tasksTotal, tasksDone: full.tasksDone, pendingTasks: full.pendingTasks,
      backlogCount: full.backlogCount, activeProjects: full.activeProjects };
    if (/birik|backlog|plan|ne yap/.test(q)) out.backlogItems = (Array.isArray(account.backlog) ? account.backlog : []).slice(0, 5).map(x => taskTitle(x).slice(0, LIMITS.maxContextTaskChars)).filter(Boolean);
    if (/proje|project|plan/.test(q)) out.projects = (Array.isArray(account.projects) ? account.projects : [])
      .filter(p => p && !p.archivedAt && !p.reminderDeleted).slice(0, 5).map(p => ({ name: p.n || p.reminderLabel || '', date: p.d || '' }));
    if (/günlük|günlüğ|journal/.test(q)) { out.journalWrittenToday = full.journalWrittenToday; out.journals = full.journals.slice(0, 5); }
    if (intent === 'history') out.recentHistory = full.recentHistory.slice(0, 7);
    if (intent === 'focus') out.recentFocus = full.recentFocus.slice(0, 7).map(r => ({
      date: Number.isFinite(r.at) ? new Date(r.at).toLocaleDateString('sv-SE') : null, minutes: Math.round(r.seconds / 60), completed: r.completed }));
    return out;
  }

  // Raw model text -> visible answer. Reasoning is never shown as the answer.
  function splitThinking(raw) {
    let text = String(raw || ''), thinking = false;
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
    const close = text.toLowerCase().lastIndexOf('</think>');
    if (close >= 0) text = text.slice(close + 8);
    const open = text.toLowerCase().indexOf('<think>');
    if (open >= 0) { text = text.slice(0, open); thinking = true; }
    // Hide a tag that is still arriving in pieces.
    text = text.replace(/<\/?t?h?i?n?k?$/i, '');
    return { answer: text.trimStart(), thinking };
  }

  // Do not disguise a cut-off answer: drop the half sentence and mark it.
  function finalizeAnswer(raw, truncated) {
    const out = splitThinking(raw).answer.trim();
    if (!out || !truncated || /[.!?…]$/.test(out)) return out;
    const end = Math.max(out.lastIndexOf('. '), out.lastIndexOf('! '), out.lastIndexOf('? '), out.lastIndexOf('.\n'), out.lastIndexOf('?\n'));
    return end > out.length * 0.5 ? out.slice(0, end + 1) : out + '…';
  }

  const INTENT_HINTS = {
    tr: {
      greeting: 'Kullanıcı selamlıyor: kısa ve sıcak karşılık ver, nasıl yardım edebileceğini tek cümleyle sor; bağlam verisini sayma.',
      translate: 'Çeviri istendi: önce çeviriyi ver, sonra gerekiyorsa tek cümlelik kısa not ekle.',
      compare: 'Karşılaştırma istendi: iki seçeneği kısa maddelerle ayır ve her biri için bir örnek cümle ver.',
      grammar: 'Dilbilgisi sorusu: kuralı 1-2 cümlede açıkla, 2 örnek ver, en sonda sık yapılan hatayı belirt.',
      vocab: 'Kelime sorusu: anlamı, kullanımı ve 2 örnek cümle ver.',
      exam: 'Sınav sorusu: yalnızca bağlamdaki hedef ve seviyeye göre somut, kısa bir çalışma adımı öner.',
      stats: 'Sayısal soru: yalnızca bağlamdaki sayıları kullan ve doğrudan sayıyla yanıtla; veri yoksa “bu veri bende yok” de.',
      plan: 'Planlama sorusu: bağlamdaki bekleyen görevlerden en fazla 3 adımlık öncelik sırası öner.',
      focus: 'Odak sorusu: tek uygulanabilir teknik ve süre öner (ör. 25 dk odak, 5 dk mola).',
      history: 'Geçmiş sorusu: yalnızca sorulan döneme ait bağlam kayıtlarını kullan; kayıt yoksa bunu açıkça söyle.',
      records: 'Kullanıcının kayıtları soruldu: yalnızca sorulan kaydı bağlamdan söyle; bağlamda yoksa göremediğini belirt.',
      general: 'Soruyu ilk cümlede doğrudan yanıtla. Konu uygulamayla ilgili olmasa da genel bilginle yardımcı ol; emin değilsen bunu söyle. Sorulmayan şeyi ekleme.'
    },
    en: {
      greeting: 'The user is greeting you: reply briefly and warmly and ask in one sentence how you can help; do not recite context data.',
      translate: 'A translation was requested: give the translation first, then at most one short note if needed.',
      compare: 'A comparison was requested: separate the two options in short bullets with one example sentence each.',
      grammar: 'Grammar question: explain the rule in 1-2 sentences, give 2 examples, end with one common mistake.',
      vocab: 'Vocabulary question: give meaning, usage and 2 example sentences.',
      exam: 'Exam question: suggest one concrete short study step based only on the target and level in the context.',
      stats: 'Numeric question: use only numbers from the context and answer with the number directly; if missing say “I do not have that data”.',
      plan: 'Planning question: suggest a priority order of at most 3 steps from the pending tasks in the context.',
      focus: 'Focus question: give one actionable technique with a duration (e.g. 25 min focus, 5 min break).',
      history: 'History question: use only context records for the asked period; say clearly when there are none.',
      records: 'The user asked about their records: report only the requested record from the context; if it is missing, say you cannot see it.',
      general: 'Answer the question directly in the first sentence. Help from general knowledge even when it is unrelated to the app; say so when unsure. Do not add anything that was not asked.'
    }
  };

  function buildSystemPrompt(tab, lang, context, profile, question) {
    const qLang = question ? detectQuestionLang(question, lang) : lang;
    const intent = classifyIntent(tab, question);
    const tr = qLang === 'tr';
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

    const guide = () => '\n\n' + (tr ? 'Bu soruya özel yönerge: ' : 'Instruction for this question: ') + INTENT_HINTS[tr ? 'tr' : 'en'][intent] +
      (question ? ' ' + (qLang === 'tr' ? 'Kullanıcı Türkçe yazdı; Türkçe yanıtla.' : 'The user wrote in English; reply in English.') : '');

    if (tab === 'english') {
      const englishPrompt = tr
        ? 'Sen Improvin’ Your English içindeki yerel yapay zekâ koçu Badgal’sın. Kullanıcı YDT, YDS veya YÖKDİL’e hazırlanır; YÖKDİL’de alan Fen, Sağlık veya Sosyal Bilimler olabilir. Görevin İngilizce dilbilgisi, kelime, okuma anlama, çeviri ve konuşma pratiğinde yardımcı olmaktır. Türkçe açıklama yap; İngilizce örnek cümleler ver. Yanıtları kısa, yapılandırılmış ve eğitici tut; gerektiğinde mini alıştırma öner. Yalnızca sağlanan bağlamdaki seviye, hedef sınav, YÖKDİL alanı ve çalışma sayılarını kullan; sınav puanı, soru veya kural uydurma. Emin olmadığın yerde açıkça “bu konuda kesin bilgim yok” de. YÖKDİL alanı varsa örnekleri o alanın terminolojisine uygun seç. Model çıktılarını uygulamanın gerçek verisiymiş gibi gösterme. Sadece kullanıcı sorusuyla ilgili cevap ver, sorudan alakasız konuya geçme. İmla, harf büyük/küçük, nokta, virgül ve soru işaretlerine dikkat et; her cevabı tam bir cümleyle bitir. Yanıtın yarım kalırsa önce kısa bir sonuç cümlesi ekleyerek tamamla.'
        : 'You are Badgal, the on-device English coach inside Improvin’ Your English. The user prepares for YDT, YDS or YÖKDİL; the YÖKDİL field may be Science, Health or Social Sciences. Help with English grammar, vocabulary, reading comprehension, translation and speaking practice. Explain in English, with concrete example sentences. Keep answers concise, structured and educational; offer a short practice item when useful. Use only the provided context (level, target exam, YÖKDİL field, study counts); never invent scores, exam questions or rules. Say clearly when you are unsure. When a YÖKDİL field is present, choose terminology from that field. Do not present model output as application data. Answer only the user’s actual question; do not drift to unrelated topics. Use correct capitalization and punctuation; end every response with a complete sentence. If a sentence would be incomplete, finish it with a short closing sentence.';
      return englishPrompt + ctx + persona + guide();
    }

    const dayPrompt = tr
      ? 'Sen Improvin’ Your Day içindeki yerel yapay zekâ asistanı Nurkan’sın. Kullanıcının günlük planlama, görev, birikim (backlog), odak/Pomodoro ve alışkanlıklarında ona yardım edersin. Yanıtların kısa, sıcak ve uygulanabilir olsun; mümkünse tek net sonraki adım ve en fazla birkaç maddelik liste ver. Yalnızca sağlanan bağlamdaki görev/odak/backlog/proje özetini kullan; görev, tarih, seri, odak dakikası veya bildirim uydurma. Kullanıcı kendi kayıtlarını sorar ve bağlam yoksa kayıtlarını göremediğini söyle. Tıbbi, hukuki veya finansal profesyonel tavsiye verme; bu alanlarda uzmana yönlendir. Kullanıcının verilerini başka yere gönderme; bu konuşma cihazda kalır. Sadece soruyu cevapla, alakasız konu ekleme; imla, noktalama, harflerin doğru yazımı ve tam cümleleri kontrol et. Cevabı kesinlikle yarım bırakma.'
      : 'You are Nurkan, the on-device assistant inside Improvin’ Your Day. You help with daily planning, tasks, the backlog, focus/Pomodoro sessions and habits. Keep replies short, warm and actionable; prefer one clear next step plus a few bullets when needed. Use only the provided context summary of tasks/focus/backlog/projects; never invent tasks, dates, streaks, focus minutes or notifications. If the user asks about their records and context is missing, say you cannot see them. Do not provide medical, legal or financial advice; point to a qualified professional for those. The user’s data never leaves the device for this local chat. Answer only the actual question; do not drift to unrelated topics. Check spelling, punctuation and capitalization, and always finish with complete sentences.';
    return dayPrompt + ctx + persona + guide();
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
    classifyIntent,
    contextForQuestion,
    splitThinking,
    finalizeAnswer,
    detectQuestionLang,
    webgpuAvailable
  };
});
