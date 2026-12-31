'use strict';
/*
 * Improvin' — on-device AI assistant UI (v1.5.4 beta).
 * Classic script. Uses IYLocalAICore for all pure logic and talks to the
 * module Web Worker. It only adds UI and new localStorage keys; it never
 * writes to the application's existing account/document stores.
 */
(function () {
  const C = window.IYLocalAICore;
  if (!C) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function account() {
    try { if (typeof A !== 'undefined' && A) return A; } catch (_) { /* global lexical binding unavailable */ }
    return null;
  }
  function accountKey() {
    const a = account();
    return String((a && (a.authUid || a.u)) || 'local');
  }
  function appLang() {
    try { if (typeof tr === 'function') return tr() ? 'tr' : 'en'; } catch (_) { /* ignore */ }
    return document.documentElement.lang === 'tr' ? 'tr' : 'en';
  }
  const t = (trText, enText) => (appLang() === 'tr' ? trText : enText);

  const SETTINGS_KEY = C.STORAGE_KEYS.settings;
  const CHATS_KEY = C.STORAGE_KEYS.chats;
  const PROFILE_KEY = C.STORAGE_KEYS.profile;

  function readJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (_) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  }

  const state = {
    settings: C.normalizeSettings(readJSON(SETTINGS_KEY, null)),
    allChats: readJSON(CHATS_KEY, {}) || {},
    profiles: readJSON(PROFILE_KEY, {}) || {},
    tab: 'day',
    modelId: C.normalizeSettings(readJSON(SETTINGS_KEY, null)).modelId,
    worker: null,
    workerReady: false,
    loadedModelId: null,
    loading: false,
    generating: false,
    requestId: 0,
    webgpu: null,
    webgpuChecked: false,
    streamMessageId: null,
    streamTab: null
  };
  state.modelId = state.settings.modelId;
  state.speed = state.settings.speed || 'medium';
  state.profile = () => {
    const key = accountKey();
    if (!state.profiles[key] || typeof state.profiles[key] !== 'object') state.profiles[key] = C.defaultProfile();
    return C.normalizeProfile(state.profiles[key]);
  };
  state.chats = () => {
    const key = accountKey();
    if (!state.allChats[key] || typeof state.allChats[key] !== 'object') state.allChats[key] = C.emptyChats();
    for (const tab of C.TABS) if (!Array.isArray(state.allChats[key][tab])) state.allChats[key][tab] = [];
    return state.allChats[key];
  };

  function persistSettings() { writeJSON(SETTINGS_KEY, state.settings); }
  function persistProfile() {
    const key = accountKey();
    state.profiles[key] = C.normalizeProfile(state.profile());
    writeJSON(PROFILE_KEY, state.profiles);
  }
  function persistChats() {
    // Write a cleaned copy to storage without replacing the live arrays:
    // in-flight messages keep their streaming/requestId metadata in memory.
    const key = accountKey();
    const stored = readJSON(CHATS_KEY, {}) || {};
    const clean = {};
    for (const tab of C.TABS) {
      clean[tab] = (state.chats()[tab] || [])
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && !(m.streaming && !String(m.content || '').trim()))
        .map(m => ({
          id: m.id, role: m.role,
          content: String(m.content || '').slice(0, C.LIMITS.maxMessageChars),
          at: m.at || Date.now()
        }))
        .slice(-C.LIMITS.maxMessagesPerTab);
    }
    stored[key] = clean;
    state.allChats[key] = state.allChats[key] || { day: [], english: [] };
    writeJSON(CHATS_KEY, stored);
  }

  /* ---------------- Global floating entry button ---------------- */
  let floatingButton = null;
  function ensureFloatingButton() {
    if (floatingButton && floatingButton.isConnected) return;
    floatingButton = document.createElement('button');
    floatingButton.type = 'button';
    floatingButton.className = 'lai-fab';
    floatingButton.setAttribute('aria-label', t('Cihaz içi yapay zekâ asistanı', 'On-device AI assistant'));
    floatingButton.setAttribute('aria-haspopup', 'dialog');
    floatingButton.innerHTML = '<span aria-hidden="true">✦</span><small>' + t('AI', 'AI') + '</small>';
    floatingButton.addEventListener('click', () => {
      const tab = (typeof IYE !== 'undefined' && IYE?.active()) ? 'english' : 'day';
      openModal(tab);
    });
    document.body.appendChild(floatingButton);
  }
  function ensureEdgeHandle() {
    if (document.querySelector('.lai-edge')) return;
    const h = document.createElement('button');
    h.type = 'button'; h.className = 'lai-edge';
    h.setAttribute('aria-label', t('Yapay zekâyı aç', 'Open AI assistant'));
    h.innerHTML = '<span aria-hidden="true">‹</span>';
    h.addEventListener('click', () => openModal((typeof IYE !== 'undefined' && IYE?.active()) ? 'english' : 'day'));
    document.body.appendChild(h);
  }
  document.addEventListener('DOMContentLoaded', () => { ensureFloatingButton(); ensureEdgeHandle(); });
  ensureEdgeHandle();
  ensureFloatingButton();

  /* ---------------- Modal construction ---------------- */

  let overlay = null;
  let els = {};

  function buildModal() {
    overlay = document.createElement('div');
    overlay.className = 'lai-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<section class="lai-modal" role="dialog" aria-modal="true" aria-labelledby="lai-title">' +
        '<header class="lai-head">' +
          '<h2 id="lai-title"><span data-lai-title>Nurkan</span> <small>v' + C.VERSION + ' · WebGPU · Transformers.js ' + C.TRANSFORMERS_VERSION + '</small></h2>' +
          '<button type="button" class="g lai-close lai-settings" data-lai-action="settings" aria-expanded="false" aria-controls="lai-toolbar" aria-label="' + t('Yapay zekâ ayarları', 'AI settings') + '">⚙</button>' +
          '<button type="button" class="g lai-close" data-lai-action="close" aria-label="' + t('Kapat', 'Close') + '">×</button>' +
        '</header>' +
        '<div class="lai-tabs" role="tablist">' +
          '<button type="button" class="lai-tab" role="tab" data-lai-tab="day" aria-selected="true">Day · Nurkan</button>' +
          '<button type="button" class="lai-tab" role="tab" data-lai-tab="english" aria-selected="false">English · Badgal</button>' +
        '</div>' +
        '<div class="lai-toolbar" id="lai-toolbar">' +
          '<label for="lai-model">' + t('Model', 'Model') + '</label>' +
          '<select id="lai-model" class="lai-select" aria-label="' + t('Yerel model seç', 'Choose local model') + '">' +
            C.MODELS.map(m => '<option value="' + m.id + '">' + m.label + '</option>').join('') +
          '</select>' +
          '<span class="lai-badge" data-lai-gpu>' + t('WebGPU kontrolü…', 'Checking WebGPU…') + '</span>' +
          '<label for="lai-speed">' + t('Hız', 'Speed') + '</label>' +
          '<select id="lai-speed" class="lai-select" aria-label="' + t('Yapay zekâ hızı', 'AI speed') + '"><option value="min">' + t('Min', 'Min') + '</option><option value="medium">' + t('Medium', 'Medium') + '</option></select>' +
          '<button type="button" class="g s lai-mini" data-lai-action="profile">' + t('Kişiselleştir', 'Personalize') + '</button>' +
          '<span class="lai-spacer"></span>' +
          '<label class="lai-context"><input type="checkbox" data-lai-context checked> ' + t('Hesap özetini ekle', 'Include account summary') + '</label>' +
          '<button type="button" class="g s lai-mini" data-lai-action="unload">' + t('Belleği boşalt', 'Unload') + '</button>' +
          '<button type="button" class="g s lai-mini" data-lai-action="clear">' + t('Sohbeti temizle', 'Clear chat') + '</button>' +
        '</div>' +
        '<div class="lai-progress" data-lai-progress hidden>' +
          '<div class="lai-bar"><i data-lai-bar></i></div>' +
          '<small data-lai-progress-text>0%</small>' +
        '</div>' +
        '<div class="lai-scroll"><div class="lai-body" data-lai-body tabindex="0" role="region" aria-label="' + t('Sohbet', 'Chat') + '">' +
        '<div class="lai-consent" data-lai-consent hidden>' +
          '<p data-lai-consent-text></p>' +
          '<div class="lai-actions">' +
            '<button type="button" class="lai-send" data-lai-action="accept-download">' + t('İndir ve başlat', 'Download & start') + '</button>' +
            '<button type="button" class="g lai-cancel" data-lai-action="cancel-consent">' + t('Vazgeç', 'Cancel') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="lai-profile" data-lai-profile hidden>' +
          '<label>' + t('Adın', 'Your name') + '<input type="text" data-lai-profile-name maxlength="80" placeholder="' + t('Nasıl hitap edeyim?', 'What should I call you?') + '"></label>' +
          '<label>' + t('Dil tercihi', 'Language preference') + '<input type="text" data-lai-profile-language maxlength="40" placeholder="Türkçe / English / ..."></label>' +
          '<label>' + t('Hedeflerin', 'Your goals') + '<textarea rows="2" data-lai-profile-goals maxlength="240" placeholder="' + t('Örn. YDS hazırlığı, odaklanma, daha düzenli hayat', 'E.g. YDS prep, focus, routine') + '"></textarea></label>' +
          '<label>' + t('Yanıt üslubu', 'Response style') + '<select data-lai-profile-tone><option value="short">' + t('Kısa', 'Short') + '</option><option value="balanced">' + t('Orta', 'Balanced') + '</option><option value="detailed">' + t('Detaylı', 'Detailed') + '</option></select></label>' +
          '<label class="lai-context"><input type="checkbox" data-lai-profile-memory checked> ' + t('Cihazda kişiselleştirmeyi hatırla', 'Remember personalization on this device') + '</label>' +
          '<div class="lai-row"><button type="button" class="lai-send" data-lai-action="save-profile">' + t('Kaydet', 'Save') + '</button><button type="button" class="g lai-cancel" data-lai-action="close-profile">' + t('Kapat', 'Close') + '</button></div>' +
        '</div>' +
        '<div class="lai-warning" data-lai-warning hidden></div>' +
        '<div class="lai-messages" data-lai-messages aria-live="polite"></div></div>' +
          '<button type="button" class="g lai-down" data-lai-action="scroll-down" hidden aria-label="' + t('Aşağı kaydır', 'Scroll down') + '">↓</button></div>' +
        '<div class="lai-composer">' +
          '<textarea data-lai-input rows="2" maxlength="4000" placeholder="' + t('Cihazdaki modele sorun…', 'Ask the on-device model…') + '"></textarea>' +
          '<div class="lai-row">' +
            '<button type="button" class="lai-send" data-lai-action="send">' + t('Gönder', 'Send') + '</button>' +
            '<button type="button" class="g lai-cancel" data-lai-action="cancel-gen" hidden>' + t('İptal', 'Cancel') + '</button>' +
          '</div>' +
          '<p class="lai-hint">' + t(
            'Model tarayıcında çalışır; mesajların sunucuya gönderilmez. İlk kullanımda model dosyaları Hugging Face’ten indirilir ve tarayıcı önbelleğinde kalır.',
            'The model runs in your browser; messages are not sent to a server. On first use model files download from Hugging Face and stay in browser cache.') +
          '</p>' +
        '</div>' +
      '</section>';
    document.body.appendChild(overlay);

    els = {
      title: $('[data-lai-title]', overlay),
      tabs: $$('.lai-tab', overlay),
      model: $('#lai-model', overlay),
      speed: $('#lai-speed', overlay),
      gpu: $('[data-lai-gpu]', overlay),
      context: $('[data-lai-context]', overlay),
      consent: $('[data-lai-consent]', overlay),
      consentText: $('[data-lai-consent-text]', overlay),
      profile: $('[data-lai-profile]', overlay),
      progress: $('[data-lai-progress]', overlay),
      bar: $('[data-lai-bar]', overlay),
      progressText: $('[data-lai-progress-text]', overlay),
      warning: $('[data-lai-warning]', overlay),
      messages: $('[data-lai-messages]', overlay),
      body: $('[data-lai-body]', overlay),
      toolbar: $('.lai-toolbar', overlay),
      settings: $('.lai-settings', overlay),
      down: $('.lai-down', overlay),
      input: $('[data-lai-input]', overlay),
      send: $('[data-lai-action="send"]', overlay),
      cancelGen: $('[data-lai-action="cancel-gen"]', overlay)
    };

    els.model.value = state.modelId;
    els.speed.value = state.speed || 'medium';
    els.context.checked = state.settings.context !== false;

    overlay.addEventListener('click', onOverlayClick);
    els.body.addEventListener('scroll', onBodyScroll, { passive: true });
    window.addEventListener('resize', updateDownButton);
    els.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); onSend(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay && !overlay.hidden) closeModal();
    });
  }

  function nearBottom() {
    const b = els.body;
    return b.scrollHeight - b.scrollTop - b.clientHeight < 60;
  }
  // Any upward scroll by the reader stops following; reaching the end resumes it.
  let follow = true, lastTop = 0;
  function trackFollow() {
    const b = els.body, gap = b.scrollHeight - b.scrollTop - b.clientHeight;
    if (b.scrollTop < lastTop - 1) follow = false;
    if (gap < 5) follow = true;
    lastTop = b.scrollTop;
    return follow;
  }
  function onBodyScroll() { trackFollow(); updateDownButton(); }
  function updateDownButton() { if (els.body) els.down.hidden = nearBottom(); }
  function toBottom() { els.body.scrollTop = els.body.scrollHeight; follow = true; lastTop = els.body.scrollTop; updateDownButton(); }
  function scrollDown() {
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    els.body.scrollTo({ top: els.body.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
  }
  // The download prompt and warnings sit above the messages; show them first.
  function showStart() {
    if (!els.consent.hidden || !els.warning.hidden) els.body.scrollTop = 0;
    else els.body.scrollTop = els.body.scrollHeight;
    updateDownButton();
  }

  function openModal(tab) {
    if (!overlay) buildModal();
    if (tab === 'day' || tab === 'english') state.tab = tab;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    syncTabs();
    renderAll();
    showStart();
    Promise.resolve(checkWebGPU()).then(showStart, () => {});
    // On touch screens focusing would open the keyboard and cover the chat.
    const touch = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    setTimeout(() => (touch ? els.body : els.input).focus({ preventScroll: true }), 30);
  }
  function closeModal() {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.style.overflow = '';
  }

  function syncTabs() {
    for (const btn of els.tabs) {
      const selected = btn.dataset.laiTab === state.tab;
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    }
    els.title.textContent = state.tab === 'english' ? 'Badgal' : 'Nurkan';
  }

  /* ---------------- WebGPU ---------------- */

  async function checkWebGPU() {
    if (state.webgpuChecked) { renderGpu(); return; }
    state.webgpuChecked = true;
    state.webgpu = await C.webgpuAvailable(navigator);
    renderGpu();
  }
  function renderGpu() {
    if (!els.gpu) return;
    if (state.webgpu === true) {
      els.gpu.dataset.state = 'ok';
      els.gpu.textContent = t('WebGPU hazır', 'WebGPU ready');
      els.warning.hidden = true;
    } else if (state.webgpu === false) {
      els.gpu.dataset.state = 'no';
      els.gpu.textContent = t('WebGPU yok', 'No WebGPU');
      els.warning.hidden = false;
      els.warning.textContent = t(
        'Bu tarayıcıda WebGPU kullanılamıyor. Büyük modeller WebGPU olmadan çok yavaş çalışır; en iyi deneyim için güncel Chrome veya Edge (masaüstü) kullan. Model yine de indirilip denenebilir ama donmalar olabilir.',
        'WebGPU is unavailable in this browser. Large models are very slow without it; use current Chrome or Edge (desktop) for the best experience. You can still download and try the model, but it may freeze.');
    } else {
      els.gpu.dataset.state = '';
      els.gpu.textContent = t('WebGPU kontrolü…', 'Checking WebGPU…');
    }
  }

  /* ---------------- Rendering ---------------- */

  function renderAll() {
    syncTabs();
    renderMessages();
    renderConsent();
    renderProgress();
    renderComposerState();
  }

  function currentChat() { return state.chats()[state.tab]; }

  function renderMessages() {
    if (!els.messages) return;
    const stick = trackFollow();
    const chat = currentChat();
    if (!chat.length) {
      els.messages.innerHTML =
        '<div class="lai-msg" data-role="system">' +
        (state.tab === 'english'
          ? t('Merhaba! Ben Badgal. YDT/YDS/YÖKDİL için İngilizce sorularını burada cihaz üzerinde yanıtlarım. Modeli ilk kullanımda indirmen gerekir.',
              'Hi! I’m Badgal. I answer your YDT/YDS/YÖKDİL English questions on-device here. The model downloads on first use.')
          : t('Merhaba! Ben Nurkan. Gün planın, görevlerin ve odak alışkanlıkların hakkında cihaz üzerinde sohbet edebiliriz. Modeli ilk kullanımda indirmen gerekir.',
              'Hi! I’m Nurkan. We can chat on-device about your day plan, tasks and focus habits. The model downloads on first use.')) +
        '</div>';
      return;
    }
    els.messages.innerHTML = chat.map(m =>
      '<div class="lai-msg" data-role="' + m.role + '" data-mid="' + (m.id || '') + '"><span class="lai-bubble-text"></span></div>'
    ).join('');
    chat.forEach((m, i) => {
      const node = els.messages.children[i];
      const text = node && $('.lai-bubble-text', node);
      if (text) paintBubble(text, m);
    });
    if (stick) toBottom(); else updateDownButton();
  }

  function renderConsent() {
    if (!els.consent) return;
    const model = C.getModel(state.modelId);
    const consented = C.hasConsent(state.settings, model.id);
    const loadedOther = state.loadedModelId && state.loadedModelId !== model.id;
    if (consented || state.loading || state.loadedModelId === model.id) {
      els.consent.hidden = true;
      return;
    }
    els.consent.hidden = false;
    els.consentText.textContent =
      model.label + ' · ' + (model.approxLabel[appLang()] || model.approxLabel.en) + ' · ' +
      t('İlk çalıştırmada Hugging Face’ten indirilir. Devam edilsin mi?',
        'Downloads from Hugging Face on first run. Continue?') +
      (loadedOther ? ' ' + t('Not: Yeni modele geçince önceki model bellekten boşaltılır.', 'Note: switching unloads the previous model from memory.') : '');
  }

  function renderProgress() {
    if (!els.progress) return;
    if (!state.loading || !state.progress) { els.progress.hidden = true; return; }
    els.progress.hidden = false;
    const p = state.progress;
    els.bar.style.width = (p.percent || 0) + '%';
    const size = p.totalMB ? ' · ' + (p.loadedMB || 0) + ' / ' + p.totalMB + ' MB' : '';
    els.progressText.textContent = (p.label || t('Model indiriliyor…', 'Downloading model…')) + ' %' + (p.percent || 0) + size;
  }

  function renderComposerState() {
    if (!els.send) return;
    const busy = state.generating;
    els.send.hidden = busy;
    els.cancelGen.hidden = !busy;
    const canLoad = C.hasConsent(state.settings, state.modelId);
    els.send.disabled = state.loading || (state.loadedModelId !== state.modelId && !canLoad);
    els.send.textContent = state.loading
      ? t('Model yükleniyor…', 'Loading model…')
      : (state.loadedModelId === state.modelId ? t('Gönder', 'Send') : canLoad ? t('Modeli yükle', 'Load model') : t('Önce modeli indir', 'Download the model first'));
  }

  /* ---------------- Worker ---------------- */

  function ensureWorker() {
    if (state.worker) return state.worker;
    const worker = new Worker(C.WORKER_URL, { type: 'module' });
    state.worker = worker;
    worker.onmessage = onWorkerMessage;
    worker.onerror = (event) => {
      state.loading = false; state.generating = false;
      const detail = event && (event.message || event.filename);
      addSystemMessage(t(
        'Model işçisi başlatılamadı. Tarayıcı CSP/worker veya CDN modülünü engelliyor' + (detail ? ': ' + detail : '.') + ' Blob veya Vercel CSP ayarlarını kontrol et ve sayfayı yenile.',
        'The model worker could not start. The browser may be blocking the worker via CSP or the CDN module' + (detail ? ': ' + detail : '.') + '. Check Blob/Vercel CSP settings and reload.'));
      renderAll();
      if (event) event.preventDefault && event.preventDefault();
    };
    worker.postMessage({ type: 'ping' });
    return worker;
  }

  function post(message) {
    const w = ensureWorker();
    w.postMessage(message);
  }

  function startLoad() {
    const model = C.getModel(state.modelId);
    if (!C.hasConsent(state.settings, model.id)) { renderConsent(); return; }
    state.loading = true;
    state.progress = { percent: 0, loadedMB: 0, totalMB: 0 };
    renderConsent(); renderProgress(); renderComposerState();
    post({ type: 'load', model: { id: model.id, hf: model.hf, dtype: model.dtype, device: model.device } });
  }

  function unloadModel() {
    if (state.generating) post({ type: 'cancel' });
    post({ type: 'dispose' });
    try { state.worker && state.worker.terminate(); } catch (_) { /* noop */ }
    state.worker = null; state.workerReady = false; state.loadedModelId = null;
    state.loading = false; state.generating = false; state.progress = null;
    addSystemMessage(t('Model bellekten boşaltıldı.', 'Model unloaded from memory.'));
    renderAll();
  }

  function onWorkerMessage(event) {
    const msg = event.data || {};
    switch (msg.type) {
      case 'progress':
        state.loading = true;
        state.progress = { percent: msg.percent || 0, loadedMB: msg.loadedMB, totalMB: msg.totalMB, label: t('Model indiriliyor…', 'Downloading model…') };
        renderProgress();
        break;
      case 'status':
        if (msg.stage === 'download') { state.progress = state.progress || { percent: 0 }; renderProgress(); }
        break;
      case 'ready':
        state.loading = false; state.workerReady = true; state.loadedModelId = msg.modelId;
        state.progress = null;
        renderConsent(); renderProgress(); renderComposerState();
        break;
      case 'token':
        appendToken(msg.requestId, msg.text || '');
        break;
      case 'done':
        finishStream(msg.requestId, C.finalizeAnswer(msg.text, msg.truncated), false);
        break;
      case 'cancelled':
        finishStream(msg.requestId, C.finalizeAnswer(msg.text), true);
        break;
      case 'disposed':
        state.loadedModelId = null; state.workerReady = false;
        renderComposerState();
        break;
      case 'error':
        state.loading = false;
        if (state.generating) finishStream(msg.requestId, '', false, msg.message);
        else addSystemMessage(t('Model hatası: ', 'Model error: ') + (msg.message || msg.code || 'unknown'));
        state.generating = false;
        renderAll();
        break;
      default:
        break;
    }
  }

  /* ---------------- Chat actions ---------------- */

  function addSystemMessage(text) {
    const chat = currentChat();
    chat.push({ id: 'sys-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), role: 'system', content: text, at: Date.now() });
    persistChats();
    if (overlay && !overlay.hidden) renderMessages();
  }

  function findStreaming(requestId) {
    const tab = state.streamTab || state.tab;
    const chat = state.allChats[accountKey()] && state.allChats[accountKey()][tab];
    if (!chat) return null;
    return chat.find(m => m.streaming && m.requestId === requestId) || chat.filter(m => m.streaming).at(-1) || null;
  }

  function appendToken(requestId, piece) {
    const msg = findStreaming(requestId);
    if (!msg) return;
    msg.raw = (msg.raw || '') + piece;
    const view = C.splitThinking(msg.raw);
    msg.thinking = view.thinking;
    msg.content = view.answer;
    const node = els.messages && $('[data-mid="' + (msg.id || '') + '"] .lai-bubble-text', els.messages);
    if (node) {
      const stick = trackFollow();
      paintBubble(node, msg);
      // Follow the reply only while the reader is already at the end.
      if (stick) toBottom(); else updateDownButton();
    }
  }

  function paintBubble(node, m) {
    if (m.streaming && !m.content) {
      if (!$('.lai-thinking', node)) node.innerHTML = '<span class="lai-thinking">' + t('düşünüyor', 'thinking') + '</span>';
    } else node.textContent = m.content || '';
  }

  function finishStream(requestId, finalText, cancelled, errorText) {
    const msg = findStreaming(requestId);
    state.generating = false;
    state.streamMessageId = null; state.streamTab = null;
    if (msg) {
      msg.streaming = false;
      if (errorText && !msg.content) msg.content = t('Yanıt üretilemedi: ', 'Could not generate a reply: ') + errorText;
      else if (finalText) msg.content = finalText;
      else if (!cancelled && !msg.content) msg.content = t('Yanıt tamamlanamadı. Soruyu kısaltıp ya da hızı “Min” yapıp yeniden dene.', 'The reply could not be completed. Shorten the question or set speed to “Min” and try again.');
      delete msg.raw; msg.thinking = false;
      if (cancelled && msg.content) msg.content += t('\n[İptal edildi]', '\n[Cancelled]');
      msg.content = String(msg.content || '').slice(0, C.LIMITS.maxMessageChars);
    }
    persistChats();
    renderMessages();
    renderComposerState();
  }

  function onSend() {
    const text = (els.input.value || '').trim();
    if (!state.generating && !state.loading && state.loadedModelId !== state.modelId && C.hasConsent(state.settings, state.modelId)) { startLoad(); return; }
    if (!text || state.generating) return;
    if (state.loading) return;
    if (!state.loadedModelId) {
      addSystemMessage(t('Önce modeli indirip yükle (onay gerekiyor).', 'Download and load the model first (consent required).'));
      renderAll();
      return;
    }
    if (state.loadedModelId !== state.modelId) {
      addSystemMessage(t('Seçili model yüklü değil; önce yeni modeli yükle.', 'The selected model is not loaded; load it first.'));
      renderConsent();
      return;
    }

    const tab = state.tab;
    const chat = state.chats()[tab];
    const userMsg = { id: 'u-' + Date.now(), role: 'user', content: text.slice(0, C.LIMITS.maxMessageChars), at: Date.now() };
    chat.push(userMsg);

    const system = C.buildSystemPrompt(tab, appLang(), C.contextForQuestion(account(), tab, text, state.settings.context), state.profile(), text);
    const history = C.messagesForModel(chat).slice(-C.LIMITS.maxModelMessages);
    const requestId = ++state.requestId;
    const assistantId = 'a-' + Date.now();
    chat.push({ id: assistantId, requestId, role: 'assistant', content: '', at: Date.now(), streaming: true });
    state.streamMessageId = assistantId; state.streamTab = tab;
    state.generating = true;

    els.input.value = '';
    persistChats();
    renderMessages();
    toBottom();
    renderComposerState();

    post({ type: 'generate', requestId, messages: [{ role: 'system', content: system }].concat(history), maxNewTokens: C.LIMITS.maxNewTokens, speed: state.speed || 'medium', thinking: C.getModel(state.loadedModelId).thinking === true });
  }

  function onCancelGeneration() {
    post({ type: 'cancel', requestId: state.requestId });
  }

  function clearChat() {
    const tab = state.tab;
    const label = tab === 'english' ? 'English · Badgal' : 'Day · Nurkan';
    const ok = typeof window.confirm === 'function'
      ? window.confirm(t(label + ' sohbeti silinsin mi? Bu yalnızca bu cihazdaki yerel sohbet geçmişini temizler.',
                       'Clear the ' + label + ' chat? This only removes the local on-device chat history.'))
      : true;
    if (!ok) return;
    state.chats()[tab] = [];
    persistChats();
    renderMessages();
  }

  /* ---------------- Event delegation ---------------- */

  function onOverlayClick(event) {
    // A click beside the panel (right side included) closes it.
    if (event.target === overlay) { closeModal(); return; }
    const tabBtn = event.target.closest('.lai-tab');
    if (tabBtn) {
      state.tab = tabBtn.dataset.laiTab;
      syncTabs(); renderMessages(); renderConsent(); showStart();
      return;
    }
    const actionEl = event.target.closest('[data-lai-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.laiAction;
    if (action === 'close') closeModal();
    else if (action === 'send') onSend();
    else if (action === 'scroll-down') scrollDown();
    else if (action === 'settings') {
      const open = els.toolbar.classList.toggle('is-open');
      els.settings.setAttribute('aria-expanded', String(open));
      updateDownButton();
    }
    else if (action === 'cancel-gen') onCancelGeneration();
    else if (action === 'clear') clearChat();
    else if (action === 'profile') {
      const p = state.profile();
      els.profile.hidden = false;
      els.toolbar.classList.remove('is-open');
      els.settings.setAttribute('aria-expanded', 'false');
      els.body.scrollTop = 0;
      $('[data-lai-profile-name]', els.profile).value = p.name;
      $('[data-lai-profile-language]', els.profile).value = p.language;
      $('[data-lai-profile-goals]', els.profile).value = p.goals;
      $('[data-lai-profile-tone]', els.profile).value = p.tone;
      $('[data-lai-profile-memory]', els.profile).checked = p.memory;
    } else if (action === 'close-profile') els.profile.hidden = true;
    else if (action === 'save-profile') {
      const key = accountKey();
      const next = C.normalizeProfile({
        name: $('[data-lai-profile-name]', els.profile).value,
        language: $('[data-lai-profile-language]', els.profile).value,
        goals: $('[data-lai-profile-goals]', els.profile).value,
        tone: $('[data-lai-profile-tone]', els.profile).value,
        memory: $('[data-lai-profile-memory]', els.profile).checked
      });
      state.profiles[key] = next;
      persistProfile();
      els.profile.hidden = true;
      addSystemMessage(t('Kişiselleştirme kaydedildi.', 'Personalization saved.'));
    }
    else if (action === 'unload') unloadModel();
    else if (action === 'accept-download') {
      const model = C.getModel(state.modelId);
      state.settings.consent[model.id] = { at: Date.now(), version: C.VERSION };
      persistSettings();
      startLoad();
    } else if (action === 'cancel-consent') {
      renderConsent();
    }
  }

  // Model select + context checkbox are form controls inside the modal.
  document.addEventListener('change', (event) => {
    if (!overlay || overlay.hidden) return;
    if (event.target === els.model) {
      state.modelId = els.model.value;
      state.settings.modelId = state.modelId;
      persistSettings();
      renderConsent(); renderComposerState();
    } else if (event.target === els.speed) {
      state.speed = els.speed.value;
      state.settings.speed = state.speed;
      persistSettings();
    } else if (event.target === els.context) {
      state.settings.context = els.context.checked;
      persistSettings();
    }
  });

  // Entry buttons are injected into re-rendered cards.
  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-lai-open]');
    if (opener) { event.preventDefault(); openModal(opener.dataset.laiOpen); }
  });
})();
