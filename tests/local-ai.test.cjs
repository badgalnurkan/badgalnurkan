'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../ai-assistant/core.js');

test('local AI registry pins exact verified Hugging Face IDs and Transformers version', () => {
  assert.equal(C.VERSION, '1.1.3');
  assert.equal(C.TRANSFORMERS_VERSION, '4.4.0');
  assert.match(C.CDN_ENTRY, /@huggingface\/transformers@4\.4\.0\/dist\/transformers\.web\.min\.js$/);
  assert.equal(C.WORKER_URL, '/ai-assistant/worker.mjs');
  const ids = C.MODELS.map(m => m.hf);
  assert.deepEqual(ids, ['onnx-community/gemma-4-E2B-it-ONNX', 'onnx-community/Qwen3.5-2B-ONNX', 'onnx-community/Qwen3-0.6B-ONNX']);
  for (const model of C.MODELS) {
    assert.equal(model.dtype, 'q4f16');
    assert.equal(model.device, 'webgpu');
    assert.ok(model.approxMB > 0);
    assert.ok(model.approxLabel.tr && model.approxLabel.en);
  }
  assert.equal(C.getModel('missing').id, C.DEFAULT_MODEL_ID);
  assert.equal(C.getModel('qwen').hf, 'onnx-community/Qwen3.5-2B-ONNX');
});

test('worker lazy-loads pinned CDN runtime only when model loading starts and supports blob CSP ping', () => {
  const fs = require('node:fs'), path = require('node:path');
  const worker = fs.readFileSync(path.join(__dirname, '..', 'ai-assistant', 'worker.mjs'), 'utf8');
  assert.ok(!worker.startsWith("import { pipeline"), 'worker has no top-level CDN runtime import');
  assert.match(worker, /const CDN_RUNTIME = 'https:\/\/cdn\.jsdelivr\.net\/npm\/\@huggingface\/transformers@4\.4\.0\/dist\/transformers\.web\.min\.js'/);
  assert.match(worker, /await ensureRuntime\(\)/);
  assert.match(worker, /onnxruntime-web\/webgpu/);
  assert.match(worker, /ORT_WEBGPU/);
  assert.match(worker, /URL\.createObjectURL\(new Blob/);
  assert.match(worker, /case 'ping':/);
  const vercel = fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8');
  assert.match(vercel, /worker-src[^;]*blob:/);
  assert.match(vercel, /child-src[^;]*blob:/);
});

test('byte and megabyte formatters are stable', () => {
  assert.equal(C.formatMB(1400), '1.4 GB');
  assert.equal(C.formatMB(512), '512 MB');
  assert.equal(C.formatBytes(2048), '2 KB');
  assert.equal(C.formatBytes(5 * 1024 * 1024), '5.0 MB');
  assert.equal(C.formatBytes(0), '');
});

test('settings normalize and consent is explicit per model', () => {
  const settings = C.normalizeSettings({ modelId: 'gemma', context: false, consent: { qwen: { at: 123 } } });
  assert.equal(settings.modelId, 'gemma');
  assert.equal(settings.context, false);
  assert.ok(C.hasConsent(settings, 'qwen'));
  assert.ok(!C.hasConsent(settings, 'gemma'));
  const fallback = C.normalizeSettings({ modelId: 'bogus', consent: { bogus: { at: 1 } } });
  assert.equal(fallback.modelId, C.DEFAULT_MODEL_ID);
  assert.deepEqual(fallback.consent, {});
  assert.ok(!C.hasConsent(C.defaultSettings(), 'qwen'));
});

test('chat history is isolated by tab, capped and strips unfinished streams', () => {
  const raw = {
    day: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }],
    english: [{ role: 'user', content: 'c' }]
  };
  const chats = C.normalizeChats(raw);
  assert.equal(chats.day.length, 2);
  assert.equal(chats.english.length, 1);
  assert.deepEqual(C.emptyChats(), { day: [], english: [] });

  const longList = Array.from({ length: 80 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i }));
  assert.equal(C.capHistory(longList).length, C.LIMITS.maxMessagesPerTab);

  const modelMessages = C.messagesForModel([
    { role: 'user', content: 'hello' },
    { role: 'assistant', content: '', streaming: true },
    { role: 'assistant', content: 'real answer' }
  ]);
  assert.deepEqual(modelMessages.map(m => m.content), ['hello', 'real answer']);
});

test('context snapshot is read-only, tab-specific and excludes secrets', () => {
  const account = {
    u: 'nur', email: 'nur@example.com', authUid: 'uid-1', pw: 'secret', token: 'tok',
    day: '2026-12-31',
    tasks: [
      { t: 'Done task', s: 'done' },
      { t: 'First pending', s: '' },
      { t: 'Second pending', s: 'pending' },
      { t: 'Missed', s: 'miss' }
    ],
    backlog: ['Later'],
    projects: [{ n: 'P', archivedAt: 1 }, { n: 'Active' }],
    journal: { '2026-12-31': { text: 'Today note' } },
    english: { level: 'B2', target: 'YÖKDİL', field: 'health', completed: { d1: 1 }, attempts: { a: 1, b: 2 }, dialogues: { c: 1 }, studyDays: { x: 1 } }
  };
  const before = JSON.stringify(account);
  const dayCtx = C.contextFromAccount(account, 'day');
  assert.equal(dayCtx.tasksTotal, 4);
  assert.equal(dayCtx.tasksDone, 1);
  assert.deepEqual(dayCtx.pendingTasks, ['First pending', 'Second pending']);
  assert.equal(dayCtx.backlogCount, 1);
  assert.equal(dayCtx.activeProjects, 1);
  assert.equal(dayCtx.journalWrittenToday, true);

  const enCtx = C.contextFromAccount(account, 'english');
  assert.equal(enCtx.level, 'B2');
  assert.equal(enCtx.targetExam, 'YÖKDİL');
  assert.equal(enCtx.yokdilField, 'health');
  assert.equal(enCtx.completedLessons, 1);
  assert.equal(enCtx.recordedAttempts, 2);
  assert.equal(enCtx.coachReplies, 1);

  assert.equal(JSON.stringify(account), before, 'context builder must not mutate the account');
  const flat = JSON.stringify(dayCtx) + JSON.stringify(enCtx);
  assert.ok(!/secret|tok|nur@example|pw/i.test(flat), 'no credentials or email in context');
  assert.deepEqual(C.contextFromAccount(null, 'day'), {});
});

test('system prompts are distinct, bilingual and carry exam guidance', () => {
  const dayTr = C.buildSystemPrompt('day', 'tr', { tasksTotal: 3 });
  const dayEn = C.buildSystemPrompt('day', 'en', {});
  const enTr = C.buildSystemPrompt('english', 'tr', { targetExam: 'YÖKDİL', yokdilField: 'science' });
  const enEn = C.buildSystemPrompt('english', 'en', {});
  assert.match(dayTr, /Nurkan/);
  assert.match(dayEn, /Nurkan/);
  assert.match(enTr, /Badgal/);
  assert.match(enTr, /YDT/);
  assert.match(enTr, /YÖKDİL/);
  assert.match(enTr, /Fen|Science/);
  assert.match(enEn, /YDS/);
  assert.match(enEn, /YÖKDİL/);
  assert.ok(dayTr !== enTr);
  assert.match(dayTr, /tasksTotal/);
});

test('webgpuAvailable detects adapters and handles missing API', async () => {
  assert.equal(await C.webgpuAvailable({}), false);
  assert.equal(await C.webgpuAvailable(null), false);
  const fakeNav = { gpu: { requestAdapter: async () => ({}) } };
  assert.equal(await C.webgpuAvailable(fakeNav), true);
  const failing = { gpu: { requestAdapter: async () => { throw new Error('no'); } } };
  assert.equal(await C.webgpuAvailable(failing), false);
});

test('question language and intent follow the question, including Turkish letters', () => {
  assert.equal(C.detectQuestionLang('What is the capital of France?', 'tr'), 'en');
  assert.equal(C.detectQuestionLang('IS THIS CORRECT, PLEASE?', 'tr'), 'en');
  assert.equal(C.detectQuestionLang('Present perfect nedir?', 'en'), 'tr');
  assert.equal(C.detectQuestionLang('ok', 'tr'), 'tr');
  const cases = [
    ['day', 'Merhaba', 'greeting'], ['day', 'Selam, bugünkü görevlerim ne?', 'records'],
    ['day', 'Bugün ne yapayım?', 'plan'], ['day', 'Kaç görevim kaldı?', 'stats'],
    ['day', 'Dün ne yaptım?', 'history'], ['day', 'How can I focus better?', 'focus'],
    ['day', 'Fransa’nın başkenti neresi?', 'general'], ['day', 'Dünya kaç yaşında?', 'general'],
    ['day', 'Explain photosynthesis', 'general'],
    ['english', 'Bu cümleyi çevir: I am late', 'translate'], ['english', 'since ile for farkı nedir?', 'compare'],
    ['english', 'What does reluctant mean?', 'vocab'], ['english', 'Present perfect nedir?', 'grammar'],
    ['english', 'YDS için nasıl çalışmalıyım?', 'exam']
  ];
  for (const [tab, q, want] of cases) assert.equal(C.classifyIntent(tab, q), want, q);
});

test('only records the question needs reach the model and the opt-out is honoured', () => {
  const account = { day: '2026-12-31', tasks: [{ t: 'Rapor yaz' }], backlog: ['Kitap oku'],
    projects: [{ n: 'Tez', d: '2027-01-10' }], journal: { '2026-12-31': { text: 'özel not' } },
    english: { level: 'B2', target: 'YDS', attempts: { a: { at: 1, day: '2026-12-30' } } } };
  assert.deepEqual(C.contextForQuestion(account, 'day', 'Bugün ne yapayım?', false), {});
  assert.deepEqual(C.contextForQuestion(account, 'day', 'Fransa’nın başkenti neresi?'), {});
  const plan = C.contextForQuestion(account, 'day', 'Bugün ne yapayım?');
  assert.deepEqual(plan.pendingTasks, ['Rapor yaz']);
  assert.deepEqual(plan.backlogItems, ['Kitap oku']);
  assert.ok(!JSON.stringify(plan).includes('özel not'));
  assert.deepEqual(C.contextForQuestion(account, 'day', 'Projelerim neler?').projects, [{ name: 'Tez', date: '2027-01-10' }]);
  assert.equal(C.contextForQuestion(account, 'english', 'since ile for farkı nedir?').recentAttempts, undefined);
  assert.match(C.buildSystemPrompt('day', 'tr', {}, null, 'What is the capital of France?'), /^You are Nurkan/);
});

test('reasoning is hidden and a cut-off answer is not disguised as complete', () => {
  assert.deepEqual(C.splitThinking('<think>a b'), { answer: '', thinking: true });
  assert.deepEqual(C.splitThinking('<think>a</think>\n\nYanıt'), { answer: 'Yanıt', thinking: false });
  assert.equal(C.splitThinking('Yanıt</thi').answer, 'Yanıt');
  assert.equal(C.finalizeAnswer('- bir\n- iki', false), '- bir\n- iki');
  assert.equal(C.finalizeAnswer('Birinci cümle tamam. İkinci', true), 'Birinci cümle tamam.');
  assert.equal(C.finalizeAnswer('Yarım kalan', true), 'Yarım kalan…');
  assert.equal(C.normalizeSettings({ speed: 'min' }).speed, 'min');
  const worker = require('node:fs').readFileSync(require('node:path').join(__dirname, '../ai-assistant/worker.mjs'), 'utf8');
  assert.match(worker, /tokenizer_encode_kwargs: \{ enable_thinking: reason \}/);
});
