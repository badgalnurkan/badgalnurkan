/*
 * Improvin' — on-device AI Web Worker (v1.1.3).
 * Runs Transformers.js + WebGPU off the main thread. Exactly one pipeline is
 * resident; loading a new model disposes the previous one first.
 *
 * Protocol (main -> worker):
 *   {type:'load', model:{id,hf,dtype,device}}
 *   {type:'generate', requestId, messages, maxNewTokens}
 *   {type:'cancel', requestId}
 *   {type:'dispose'}
 * Worker -> main:
 *   {type:'status', stage, modelId?}
 *   {type:'progress', modelId, percent, loadedMB, totalMB, file}
 *   {type:'ready', modelId}
 *   {type:'token', requestId, text}
 *   {type:'done', requestId, text}
 *   {type:'cancelled', requestId}
 *   {type:'error', requestId?, code, message}
 *   {type:'disposed'}
 */
let pipeline = null;
let TextStreamer = null;
let runtimePromise = null;

const CDN_RUNTIME = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.web.min.js';
const ORT_WEBGPU = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.bundle.min.mjs';
const ORT_ALL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.all.bundle.min.mjs';

async function ensureRuntime() {
  if (pipeline && TextStreamer) return;
  if (!runtimePromise) runtimePromise = (async () => {
    // The upstream ESM bundle contains bare "onnxruntime-web/webgpu" specifiers.
    // Bare package specifiers are not resolved inside remote Web Workers, so
    // fetch once, rewrite those specifiers to exact jsDelivr URLs, then import
    // the rewritten module from a same-worker blob URL.
    const response = await fetch(CDN_RUNTIME, { cache: 'force-cache', mode: 'cors', credentials: 'omit' });
    if (!response.ok) throw new Error('TRANSFORMERS_RUNTIME_HTTP_' + response.status);
    let source = await response.text();
    source = source
      .replaceAll('"onnxruntime-web/webgpu"', '"' + ORT_WEBGPU + '"')
      .replaceAll("'onnxruntime-web/webgpu'", "'" + ORT_WEBGPU + "'")
      .replaceAll('"onnxruntime-web"', '"' + ORT_ALL + '"')
      .replaceAll("'onnxruntime-web'", "'" + ORT_ALL + "'");
    const blobUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    try {
      const mod = await import(blobUrl);
      pipeline = mod.pipeline;
      TextStreamer = mod.TextStreamer;
      if (!pipeline || !TextStreamer) throw new Error('TRANSFORMERS_RUNTIME_EXPORT_MISSING');
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  })().catch(error => { runtimePromise = null; throw error; });
  await runtimePromise;
}

let pipe = null;
let loadedModelId = null;
let generationToken = 0;
let progressFiles = new Map();

function post(message) {
  try { self.postMessage(message); } catch (_) { /* worker closing */ }
}

function mb(bytes) {
  return Number.isFinite(bytes) ? bytes / (1024 * 1024) : 0;
}

function resetProgress() {
  progressFiles = new Map();
}

function aggregateProgress(modelId) {
  let loaded = 0;
  let total = 0;
  let currentFile = '';
  for (const [file, value] of progressFiles.entries()) {
    loaded += value.loaded || 0;
    total += value.total || 0;
    if (value.file === file) currentFile = file;
  }
  const percent = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  post({
    type: 'progress',
    modelId,
    percent,
    loadedMB: Math.round(mb(loaded) * 10) / 10,
    totalMB: Math.round(mb(total) * 10) / 10,
    file: currentFile
  });
}

async function disposePipeline() {
  generationToken++;
  const current = pipe;
  pipe = null;
  loadedModelId = null;
  if (current) {
    try {
      if (typeof current.dispose === 'function') await current.dispose();
      else if (current.model && typeof current.model.dispose === 'function') await current.model.dispose();
    } catch (_) { /* best-effort release */ }
  }
}

async function loadModel(model) {
  if (!model || !model.hf) throw new Error('INVALID_MODEL');
  if (loadedModelId === model.id && pipe) {
    post({ type: 'ready', modelId: model.id, cached: true });
    return;
  }
  // Hard guarantee: never keep two models in memory.
  await disposePipeline();
  resetProgress();
  post({ type: 'status', stage: 'runtime', modelId: model.id });
  await ensureRuntime();
  post({ type: 'status', stage: 'download', modelId: model.id });

  const next = await pipeline('text-generation', model.hf, {
    dtype: model.dtype || 'q4f16',
    device: model.device || 'webgpu',
    progress_callback: (info) => {
      try {
        if (!info) return;
        const file = info.file || info.name || 'model';
        if (info.status === 'progress' && Number.isFinite(info.loaded) && Number.isFinite(info.total)) {
          progressFiles.set(file, { file, loaded: info.loaded, total: info.total });
          aggregateProgress(model.id);
        } else if (info.status === 'progress_total' && Number.isFinite(info.progress)) {
          post({
            type: 'progress', modelId: model.id, percent: Math.round(info.progress),
            loadedMB: 0, totalMB: 0, file: ''
          });
        } else if (info.status === 'ready' || info.status === 'done') {
          if (info.file && progressFiles.has(info.file)) {
            const prev = progressFiles.get(info.file);
            progressFiles.set(info.file, { ...prev, loaded: prev.total || prev.loaded });
            aggregateProgress(model.id);
          }
          post({ type: 'status', stage: info.status, modelId: model.id, file: info.file });
        } else if (info.status) {
          post({ type: 'status', stage: info.status, modelId: model.id, file: info.file });
        }
      } catch (_) { /* progress reporting must never break loading */ }
    }
  });

  pipe = next;
  loadedModelId = model.id;
  post({ type: 'ready', modelId: model.id });
}

async function generate(requestId, messages, maxNewTokens, speed, thinking) {
  if (!pipe) {
    post({ type: 'error', requestId, code: 'MODEL_NOT_LOADED', message: 'Model henüz yüklenmedi.' });
    return;
  }
  const token = ++generationToken;
  let accumulated = '';
  let cancelled = false;
  let tokenCount = 0;

  const streamer = new TextStreamer(pipe.tokenizer, {
    skip_prompt: true,
    skip_special_tokens: true,
    token_callback_function: (tokens) => { tokenCount += tokens.length; },
    callback_function: (text) => {
      if (token !== generationToken) {
        cancelled = true;
        // Throwing unwinds generation and stops further token work.
        throw new Error('LOCAL_AI_CANCELLED');
      }
      const piece = String(text || '');
      accumulated += piece;
      post({ type: 'token', requestId, text: piece });
    }
  });

  try {
    const reason = thinking === true && speed !== 'min';
    const limit = speed === 'min' ? 200
      : reason ? 1536 : Math.min(1024, Math.max(64, Number(maxNewTokens) || 640));
    await pipe(messages, {
      max_new_tokens: limit,
      do_sample: false,
      repetition_penalty: 1.05,
      // Chat-template options must go here; as a top-level option Transformers.js
      // forwards them to generate() and the template never sees them.
      tokenizer_encode_kwargs: { enable_thinking: reason },
      streamer
    });
    if (token === generationToken) post({ type: 'done', requestId, text: accumulated, truncated: tokenCount >= limit });
    else post({ type: 'cancelled', requestId, text: accumulated });
  } catch (error) {
    if (cancelled || token !== generationToken || /CANCELLED|abort/i.test(String(error && error.message))) {
      post({ type: 'cancelled', requestId, text: accumulated });
    } else {
      post({ type: 'error', requestId, code: 'GENERATION_FAILED', message: String((error && error.message) || error) });
    }
  }
}

self.onmessage = async (event) => {
  const message = event.data || {};
  try {
    switch (message.type) {
      case 'ping':
        post({ type: 'pong' });
        break;
      case 'load':
        await loadModel(message.model);
        break;
      case 'generate':
        await generate(message.requestId, message.messages, message.maxNewTokens, message.speed, message.thinking);
        break;
      case 'cancel':
        generationToken++;
        post({ type: 'cancelled', requestId: message.requestId });
        break;
      case 'dispose':
        await disposePipeline();
        resetProgress();
        post({ type: 'disposed' });
        break;
      default:
        post({ type: 'error', code: 'UNKNOWN_MESSAGE', message: message.type });
    }
  } catch (error) {
    post({
      type: 'error',
      requestId: message.requestId,
      code: error && error.name === 'TypeError' ? 'WORKER_LOAD_FAILED' : 'WORKER_ERROR',
      message: String((error && error.message) || error)
    });
  }
};
