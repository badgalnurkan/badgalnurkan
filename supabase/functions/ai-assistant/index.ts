import { createAIHandler } from './handler.mjs';
// AI assistant function: routes authenticated assistant questions to a real
// model server selected by the user's GPU/storage class, with a safe local
// fallback when no model endpoint is configured.
Deno.serve(createAIHandler({ env: (key) => Deno.env.get(key) || '' }));
