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
  state.chats = () => {
    const key = accountKey();
    if (!state.allChats[key] || typeof state.allChats[key] !== 'object') state.allChats[key] = C.emptyChats();
    for (const tab of C.TABS) if (!Array.isArray(state.allChats[key][tab])) state.allChats[key][tab] = [];
    return state.allChats[key];
  };

  function persistSettings() { writeJSON(SETTINGS_KEY, state.settings); }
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

  /* ---------------- Entry buttons on existing cards ---------------- */

  const ENTRY = [
    { tab: 'day', selector: '#nur-assistant' },
    { tab: 'english', selector: '#badgal' }
  ];

  function enhanceCards() {
    for (const { tab, selector } of ENTRY) {
      const card = $(selector);
      if (!card || card.querySelector('[data-lai-open="' + tab + '"]')) continue;
      const wrap = document.createElement('div');
      wrap.className = 'lai-entry';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'g s lai-entry-btn';
      btn.setAttribute('data-lai-open', tab);
      btn.textContent = t('Cihaz içi sohbet (beta)', 'On-device chat (beta)');
      wrap.appendChild(btn);
      card.appendChild(wrap);
    }
  }
  let enhanceQueued = false;
  function scheduleEnhance() {
    if (enhanceQueued) return;
    enhanceQueued = true;
    requestAnimationFrame(() => { enhanceQueued = false; enhanceCards(); });
  }
  new MutationObserver(scheduleEnhance).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', enhanceCards);
  enhanceCards();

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
          '<button type="button" class="g lai-close" data-lai-action="close" aria-label="' + t('Kapat', 'Close') + '">×</button>' +
        '</header>' +
        '<div class="lai-tabs" role="tablist">' +
          '<button type="button" class="lai-tab" role="tab" data-lai-tab="day" aria-selected="true">Day · Nurkan</button>' +
          '<button type="button" class="lai-tab" role="tab" data-lai-tab="english" aria-selected="false">English · Badgal</button>' +
        '</div>' +
        '<div class="lai-toolbar">' +
          '<label for="lai-model">' + t('Model', 'Model') + '</label>' +
          '<select id="lai-model" class="lai-select" aria-label="' + t('Yerel model seç', 'Choose local model') + '">' +
            C.MODELS.map(m => '<option value="' + m.id + '">' + m.label + '</option>').join('') +
          '</select>' +
          '<span class="lai-badge" data-lai-gpu>' + t('WebGPU kontrolü…', 'Checking WebGPU…') + '</span>' +
          '<span class="lai-spacer"></span>' +
          '<label class="lai-context"><input type="checkbox" data-lai-context checked> ' + t('Hesap özetini ekle', 'Include account summary') + '</label>' +
          '<button type="button" class="g s lai-mini" data-lai-action="unload">' + t('Belleği boşalt', 'Unload') + '</button>' +
          '<button type="button" class="g s lai-mini" data-lai-action="clear">' + t('Sohbeti temizle', 'Clear chat') + '</button>' +
        '</div>' +
        '<div class="lai-consent" data-lai-consent hidden>' +
          '<p data-lai-consent-text></p>' +
          '<div class="lai-actions">' +
            '<button type="button" class="lai-send" data-lai-action="accept-download">' + t('İndir ve başlat', 'Download & start') + '</button>' +
            '<button type="button" class="g lai-cancel" data-lai-action="cancel-consent">' + t('Vazgeç', 'Cancel') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="lai-progress" data-lai-progress hidden>' +
          '<div class="lai-bar"><i data-lai-bar></i></div>' +
          '<small data-lai-progress-text>0%</small>' +
        '</div>' +
        '<div class="lai-warning" data-lai-warning hidden></div>' +
        '<div class="lai-messages" data-lai-messages aria-live="polite"></div>' +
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
      gpu: $('[data-lai-gpu]', overlay),
      context: $('[data-lai-context]', overlay),
      consent: $('[data-lai-consent]', overlay),
      consentText: $('[data-lai-consent-text]', overlay),
      progress: $('[data-lai-progress]', overlay),
      bar: $('[data-lai-bar]', overlay),
      progressText: $('[data-lai-progress-text]', overlay),
      warning: $('[data-lai-warning]', overlay),
      messages: $('[data-lai-messages]', overlay),
      input: $('[data-lai-input]', overlay),
      send: $('[data-lai-action="send"]', overlay),
      cancelGen: $('[data-lai-action="cancel-gen"]', overlay)
    };

    els.model.value = state.modelId;
    els.context.checked = state.settings.context !== false;

    overlay.addEventListener('click', onOverlayClick);
    els.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); onSend(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay && !overlay.hidden) closeModal();
    });
  }

  function openModal(tab) {
    if (!overlay) buildModal();
    if (tab === 'day' || tab === 'english') state.tab = tab;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    syncTabs();
    renderAll();
    checkWebGPU();
    setTimeout(() => els.input && els.input.focus({ preventScroll: true }), 30);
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
      if (text) text.textContent = m.content || (m.streaming ? '…' : '');
    });
    els.messages.scrollTop = els.messages.scrollHeight;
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
    els.send.disabled = state.loading || !state.loadedModelId;
    els.send.textContent = state.loading
      ? t('Model yükleniyor…', 'Loading model…')
      : (state.loadedModelId ? t('Gönder', 'Send') : t('Önce modeli yükle', 'Load model first'));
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
        finishStream(msg.requestId, msg.text || '', false);
        break;
      case 'cancelled':
        finishStream(msg.requestId, msg.text || '', true);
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
    msg.content += piece;
    const node = els.messages && $('[data-mid="' + (msg.id || '') + '"] .lai-bubble-text', els.messages);
    if (node) {
      node.textContent = msg.content;
      els.messages.scrollTop = els.messages.scrollHeight;
    }
  }

  function finishStream(requestId, finalText, cancelled, errorText) {
    const msg = findStreaming(requestId);
    state.generating = false;
    state.streamMessageId = null; state.streamTab = null;
    if (msg) {
      msg.streaming = false;
      if (errorText && !msg.content) msg.content = t('Yanıt üretilemedi: ', 'Could not generate a reply: ') + errorText;
      else if (finalText && finalText.length >= (msg.content || '').length) msg.content = finalText;
      if (cancelled && msg.content) msg.content += t('\n[İptal edildi]', '\n[Cancelled]');
      msg.content = String(msg.content || '').slice(0, C.LIMITS.maxMessageChars);
    }
    persistChats();
    renderMessages();
    renderComposerState();
  }

  function onSend() {
    const text = (els.input.value || '').trim();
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

    const system = C.buildSystemPrompt(tab, appLang(), C.contextFromAccount(account(), tab), state.settings.context !== false);
    const history = C.messagesForModel(chat);
    const requestId = ++state.requestId;
    const assistantId = 'a-' + Date.now();
    chat.push({ id: assistantId, requestId, role: 'assistant', content: '', at: Date.now(), streaming: true });
    state.streamMessageId = assistantId; state.streamTab = tab;
    state.generating = true;

    els.input.value = '';
    persistChats();
    renderMessages();
    renderComposerState();

    post({ type: 'generate', requestId, messages: [{ role: 'system', content: system }].concat(history), maxNewTokens: C.LIMITS.maxNewTokens });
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
    const tabBtn = event.target.closest('.lai-tab');
    if (tabBtn) {
      state.tab = tabBtn.dataset.laiTab;
      syncTabs(); renderMessages(); renderConsent();
      return;
    }
    const actionEl = event.target.closest('[data-lai-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.laiAction;
    if (action === 'close') closeModal();
    else if (action === 'send') onSend();
    else if (action === 'cancel-gen') onCancelGeneration();
    else if (action === 'clear') clearChat();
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
