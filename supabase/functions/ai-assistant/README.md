# ai-assistant (Nurkan & Badgal)

Authenticated chat proxy for the two in-app assistants:

- `assistant: "nurkan"` → Day assistant
- `assistant: "badgal"` → English assistant

The browser sends the user's question, a small **read-only** context object built
from that user's own records, and a hardware class (`gpu`, `vramMB`). The
function verifies the Supabase JWT, selects a model tier from the hardware, and
forwards the prompt to an OpenAI-compatible model server. The function never
writes user data and never trusts a user id from the body.

## Request

`POST /functions/v1/ai-assistant`

```json
{
  "assistant": "nurkan | badgal",
  "question": "string (<= 1200 chars)",
  "context": { "...": "stringified, <= 4000 chars per field" },
  "hardware": { "gpu": "dedicated|integrated|none|unknown", "vramMB": 0 }
}
```

Headers: `Authorization: Bearer <supabase access token>`, `apikey: <anon key>`.

## Hardware → model tier

| Tier   | When                                                        | Default model   |
|--------|-------------------------------------------------------------|-----------------|
| small  | low RAM / no GPU                                            | `tiny-llama-1b` |
| medium | integrated GPU or >= 8 GB RAM                               | `llama-3.2-3b`  |
| large  | dedicated GPU >= 6 GB VRAM or >= 16 GB RAM + 256 GB storage | `llama-3.1-8b`  |

Override the exact model with the `AI_DEFAULT_MODEL` secret.

## Required secrets

Set these in the Supabase project that serves the function:

- `AI_MODEL_SERVER_URL` — base URL of an **OpenAI-compatible** server
  (for example a vLLM, Ollama `--openai`, llama.cpp server, or hosted gateway).
  The function calls `${AI_MODEL_SERVER_URL}/v1/chat/completions`.
- `AI_MODEL_SERVER_KEY` — optional bearer key for that server.
- `AI_DEFAULT_MODEL` — optional model id override.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` (or the publishable keys) are provided by
  the Supabase runtime / existing function configuration.

If `AI_MODEL_SERVER_URL` is not set, the function returns
`502 MODEL_NOT_CONFIGURED`; the web app then falls back to its local
deterministic answers, so the UI never breaks.

## Deploy

From the repository root:

```bash
supabase functions deploy ai-assistant --project-ref <your-project-ref>
supabase secrets set AI_MODEL_SERVER_URL=https://your-model-server.example
supabase secrets set AI_MODEL_SERVER_KEY=...
```

If you use a **separate** Supabase project for AI, set
`AI_ASSISTANT_URL` (and `AI_ASSISTANT_KEY` if its anon key differs) in
`index.html`; the browser then calls that project's function while the user's
login JWT still comes from the main project. In that split setup the AI project
must accept the main project's JWT (shared JWT secret / custom verification) or
the function must be adapted to validate the main project's issuer.

## Model server contract

The upstream server must implement:

```
POST /v1/chat/completions
Authorization: Bearer <AI_MODEL_SERVER_KEY>
{ "model": "...", "messages": [{"role":"system",...},{"role":"user",...}],
  "temperature": 0.3, "max_tokens": 500, "stream": false }
```

and return the standard `choices[0].message.content` shape.

## Privacy

Only the minimal context needed to answer is forwarded. Do not add raw journal
text, email addresses, password hashes, or full account dumps to the context.
The system prompt instructs the model to answer only from supplied context and
general knowledge, and to say when it does not know.
