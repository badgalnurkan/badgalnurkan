// AI assistant handler for Improvin' your day.
// Loads/selects a real language model based on the user's GPU + storage class
// and answers assistant questions (Nurkan = Day, Badgal = English).
//
// Deploy notes (operator handles infra):
//   supabase functions deploy ai-assistant --project <ref>
//   Set secrets:
//     AI_MODEL_SERVER_URL   - base URL of your dedicated inference server
//     AI_MODEL_SERVER_KEY   - optional bearer key for the inference server
//     AI_DEFAULT_MODEL      - default model id (e.g. 'llama-3.2-3b')
//
// The frontend sends { assistant, question, context, hardware, modelPreference }.
// This handler verifies the Supabase JWT, picks a model tier from the reported
// hardware, forwards to the model server, and returns { answer, model, provider }.
//
// If AI_MODEL_SERVER_URL is not set, the handler returns MODEL_NOT_CONFIGURED
// so the frontend can fall back to its local deterministic answers.

export const ALLOWED_ORIGINS = [
  'https://badgalnurkan.com',
  'https://www.badgalnurkan.com',
  'https://badgalnurkan.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5500',
];
export const REQUEST_METHODS = ['POST'];
export const MAX_QUESTION_CHARS = 1200;
export const MAX_CONTEXT_CHARS = 4000;

function reply(data, status = 200, headers = {}) {
  const h = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin',
    ...headers,
  };
  return new Response(JSON.stringify(data), { status, headers });
}

function corsHeaders(origin) {
  const h = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    Object.assign(h, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'authorization,apikey,content-type',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
    });
  }
  return h;
}

export function modelTierFromHardware(hardware = {}) {
  // hardware: { gpu: 'dedicated'|'integrated'|'none'|'unknown', vramMB?: number,
  //            storageGB?: number, ramGB?: number, platform?: string }
  const gpu = String(hardware.gpu || 'unknown').toLowerCase();
  const vram = Number(hardware.vramMB) || 0;
  const storage = Number(hardware.storageGB) || 0;
  const ram = Number(hardware.ramGB) || 0;

  // Large: dedicated GPU with >= 6GB VRAM OR >= 16GB RAM with decent storage
  if ((gpu === 'dedicated' && vram >= 6000) || (ram >= 16 && storage >= 256)) {
    return 'large';
  }
  // Medium: integrated GPU or >= 8GB RAM
  if (gpu === 'integrated' || ram >= 8 || storage >= 128) {
    return 'medium';
  }
  // Small: everything else
  return 'small';
}

export function modelForTier(tier, preferred = '') {
  const map = {
    small: ['tiny-llama-1b', 'phi-2-2.7b', 'qwen-1.5-0.5b'],
    medium: ['llama-3.2-3b', 'gemma-2-2b', 'qwen-1.5-1.8b'],
    large: ['llama-3.1-8b', 'mixtral-8x7b', 'qwen-2.5-14b'],
  };
  const options = map[tier] || map.small;
  if (preferred && options.includes(preferred)) return preferred;
  return options[0];
}

export function buildSystemPrompt(assistant, context = {}) {
  const base =
    'You are a helpful, honest assistant for the "Improvin\' your day" personal productivity app. ' +
    'Answer ONLY from the user\'s provided context and general knowledge. ' +
    'Do not invent facts, do not mix up the user\'s data, and do not claim capabilities you do not have. ' +
    'If you do not know, say so. Keep answers short, friendly, and in the user\'s language (Turkish/English).';

  if (assistant === 'nurkan') {
    return (
      base +
      '\nRole: Nurkan (Day assistant, v1.0.0). You track the user\'s Day tasks, backlog, focus sessions, ' +
      'projects and journal. Give practical task/backlog/focus suggestions. Never invent task data. ' +
      'Context (read-only): ' +
      JSON.stringify(context)
    );
  }
  if (assistant === 'badgal') {
    return (
      base +
      '\nRole: Badgal (English assistant, v1.0.0). You track the user\'s English study: level, target exam, ' +
      'weak topics, attempts, coach dialogues and model phrase sources. Give study/grammar/vocabulary advice. ' +
      'Never invent question data or exam fields. Show YÖKDİL field only when target is YÖKDİL. ' +
      'Context (read-only): ' +
      JSON.stringify(context)
    );
  }
  return base + '\nContext: ' + JSON.stringify(context);
}

function sanitizeText(s) {
  return String(s || '').slice(0, MAX_QUESTION_CHARS);
}

function sanitizeContext(ctx) {
  if (!ctx || typeof ctx !== 'object') return {};
  const out = {};
  for (const k of Object.keys(ctx)) {
    out[k] = String(ctx[k] || '').slice(0, MAX_CONTEXT_CHARS);
  }
  return out;
}

export async function verifySupabaseJWT(bearer, base, publicKey) {
  if (!/^Bearer [^\s]{20,8192}$/.test(bearer)) return { ok: false, code: 'UNAUTHORIZED' };
  const auth = await fetch(base + '/auth/v1/user', {
    headers: { apikey: publicKey, Authorization: bearer },
    signal: AbortSignal.timeout(10000),
  });
  if (!auth.ok) return { ok: false, code: 'UNAUTHORIZED' };
  const user = await auth.json();
  if (!user?.id || user.is_anonymous) return { ok: false, code: 'UNAUTHORIZED' };
  return { ok: true, user };
}

function parseJWTClaims(bearer) {
  try {
    const payload = bearer.slice(7).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch (_) {
    return null;
  }
}

function recentAuthentication(claims, uid, at = Date.now()) {
  if (!claims || claims.sub !== uid || claims.role !== 'authenticated' || !claims.session_id || claims.is_anonymous === true) return false;
  const methods = ['password', 'oauth', 'otp', 'totp', 'sso/saml'];
  return (
    Array.isArray(claims.amr) &&
    claims.amr.some((x) => methods.includes(x.method) && Number.isFinite(x.timestamp) && x.timestamp * 1000 <= at && at - x.timestamp * 1000 < 600000)
  );
}

export async function forwardToModelServer(modelServerUrl, modelServerKey, model, systemPrompt, question) {
  if (!modelServerUrl) return { ok: false, code: 'MODEL_NOT_CONFIGURED' };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    const headers = { 'Content-Type': 'application/json' };
    if (modelServerKey) headers['Authorization'] = 'Bearer ' + modelServerKey;
    const response = await fetch(modelServerUrl + '/v1/chat/completions', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question },
        ],
        temperature: 0.3,
        max_tokens: 500,
        stream: false,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return { ok: false, code: 'MODEL_SERVER_ERROR', status: response.status, detail: text.slice(0, 200) };
    }
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content || '';
    return { ok: true, answer: answer.trim(), model, provider: 'model_server' };
  } catch (e) {
    if (e.name === 'AbortError') return { ok: false, code: 'MODEL_TIMEOUT' };
    return { ok: false, code: 'MODEL_NETWORK', detail: String(e.message || e).slice(0, 200) };
  }
}

export async function createAIHandler({ env, fetchImpl = fetch, now = () => Date.now() }) {
  const get = (k) => env(k) || '';
  const base = get('SUPABASE_URL');
  const publicKey = get('SUPABASE_PUBLISHABLE_KEYS') || get('SUPABASE_ANON_KEY') || '';
  const modelServerUrl = get('AI_MODEL_SERVER_URL');
  const modelServerKey = get('AI_MODEL_SERVER_KEY');
  const defaultModel = get('AI_DEFAULT_MODEL') || '';

  if (!base || !publicKey) {
    return async () => reply({ code: 'SERVER_CONFIGURATION_ERROR' }, 503);
  }

  return async (req) => {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return reply({ code: 'ORIGIN_NOT_ALLOWED' }, 403, headers);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method !== 'POST') return reply({ code: 'METHOD_NOT_ALLOWED' }, 405, headers);

    const bearer = req.headers.get('authorization') || '';
    const auth = await verifySupabaseJWT(bearer, base, publicKey);
    if (!auth.ok) return reply({ code: auth.code }, 401, headers);

    const uid = auth.user.id;
    // A verified, non-anonymous JWT is sufficient for the chat assistant.
    // Sensitive account actions keep the stricter recent-authentication rule.
    const claims = parseJWTClaims(bearer);

    let body;
    try {
      const reader = req.body?.getReader();
      if (!reader) return reply({ code: 'INVALID_REQUEST' }, 400, headers);
      let length = 0;
      const parts = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > 65536) {
          await reader.cancel();
          return reply({ code: 'INVALID_REQUEST' }, 413, headers);
        }
        parts.push(value);
      }
      const bytes = new Uint8Array(length);
      let offset = 0;
      for (const part of parts) {
        bytes.set(part, offset);
        offset += part.length;
      }
      body = JSON.parse(new TextDecoder().decode(bytes));
    } catch (_) {
      return reply({ code: 'INVALID_REQUEST' }, 400, headers);
    }

    const assistant = body?.assistant;
    const question = sanitizeText(body?.question);
    const context = sanitizeContext(body?.context);
    const hardware = body?.hardware || {};
    const modelPreference = String(body?.modelPreference || '');

    if (!['nurkan', 'badgal'].includes(assistant)) return reply({ code: 'INVALID_ASSISTANT' }, 400, headers);
    if (!question) return reply({ code: 'EMPTY_QUESTION' }, 400, headers);

    const tier = modelTierFromHardware(hardware);
    const model = modelForTier(tier, defaultModel || modelPreference);

    const systemPrompt = buildSystemPrompt(assistant, { ...context, assistant, uid, tier, model });
    const result = await forwardToModelServer(modelServerUrl, modelServerKey, model, systemPrompt, question);

    if (!result.ok) {
      // Return the code so the frontend can fall back to local answers.
      return reply({ code: result.code, model, provider: 'none', detail: result.detail }, 502, headers);
    }

    return reply(
      { ok: true, answer: result.answer, model: result.model, provider: result.provider, tier },
      200,
      headers
    );
  };
}
