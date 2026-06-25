# AGENTS.md — Operating Contract for the Coding Agent

This file is the always-on contract. Follow it on every task. When a task in
`docs/03_BUILD_PLAN.md` conflicts with this file, stop and flag the conflict rather than guessing.

> Cursor note: this is the portable `AGENTS.md` standard. If you prefer `.cursor/rules/*.mdc`,
> split this file by concern (stack, retrieval, providers, accounting) into scoped rule files.
> The content is what matters.

---

## 1. Stack and conventions (non-negotiable)

- **Framework:** Next.js (App Router), TypeScript strict mode. No JavaScript files.
- **DB:** Supabase Postgres with the `pgvector` extension. Migrations live in `supabase/migrations`.
- **LLM layer:** Vercel AI SDK as the provider abstraction. Do not write raw `fetch` calls to
  provider REST endpoints unless the SDK genuinely cannot express the feature — if so, isolate it
  in a single adapter file and document why.
- **Streaming:** Server-Sent Events from a Next.js route handler. Not WebSocket (this is one-directional
  token push; WS adds bidirectional complexity we don't need).
- **Styling:** Tailwind. Keep the UI clean and legible; this is an internal tool, not a marketing site.
- **Package manager:** pnpm.
- **Secrets:** API keys are server-only env vars. They must never reach the browser bundle, never
  appear in client components, never be returned in an API response. Verify this before completing any
  provider task.

## 2. Project structure (target)

```
app/
  api/chat/route.ts        # POST /chat — SSE streaming endpoint
  page.tsx                 # chat UI
components/                # UI components (client)
lib/
  providers/               # one adapter per provider, behind a shared interface
    index.ts               # provider registry + normalized callModel()
    anthropic.ts
    openai.ts
    gemini.ts
  rag/                     # retrieval, chunking, query contextualization
  usage/                   # token counting, cost calc, context-window math
  kb/                      # ingestion scripts
config/models.json         # model registry (source of truth — already provided)
knowledge-base/            # source documents (already provided)
supabase/migrations/
```

## 3. Correctness rules that decide whether this is good or just a checkbox

These are the failure modes that separate a real build from a demo. Treat them as acceptance gates,
not nice-to-haves. The technical spec explains each in depth.

1. **Aggregation queries must work.** Questions like "which products support SAML 2.0 SSO?" or
   "compare Pro vs Enterprise across products" require facts from *every* product, not the
   top-k most similar chunks. Route these to the structured capability matrix
   (`knowledge-base/capabilities.json`), not naive vector top-k. A partial matrix presented as
   complete is a wrong answer that looks grounded — the worst kind.

2. **Multi-turn retrieval requires query contextualization.** Before retrieving on a follow-up
   ("what about the Enterprise tier?"), condense the conversation into a standalone search query.
   Retrieving on the raw latest message alone will miss the product and the topic. This step is
   mandatory, not optional.

3. **Tables must survive chunking.** Pricing tiers, SLA matrices, and integration version tables
   must not be split mid-table by the chunker. Use structure-aware chunking or store tabular facts
   as records. A pricing table cut in half produces confident wrong answers.

4. **Grounding + honest refusal.** Every answer cites the chunks it used (`sourceChunks` is returned
   by the API and surfaced in the UI). If the retrieved context does not contain the answer, the bot
   says so plainly. It never fills gaps from model priors.

5. **Per-model context-window math.** The context limit changes when the user switches models, and
   tokenizers differ, so the same prompt has different token counts per provider. Read limits from
   `config/models.json` and recompute on every model switch. The warning denominator is
   system prompt + retrieved chunks + history + current message — not just the visible conversation.

6. **Cost is post-hoc for output.** You cannot count output tokens before generating them. Input cost
   can show immediately; total settles on stream completion. Do not display a fabricated output cost
   mid-stream.

7. **Mid-stream fallback policy.** Detect provider availability *before* streaming starts and fail over
   cleanly then. If a stream dies after tokens have been sent, do not splice a second model's output onto
   the first — either restart visibly on the secondary or surface an honest error. Define this explicitly;
   do not let it be emergent behavior.

## 4. Data and grounding discipline

- The bot's knowledge is exactly `knowledge-base/`. Do not let the model answer TechCorp product
  questions from training priors. The system prompt must enforce grounding and refusal.
- Never edit `knowledge-base/` or `config/models.json` to make a feature easier. They are inputs.
  If they're wrong or insufficient, flag it.
- All product facts in responses must be traceable to a source chunk.

## 5. Working style

- Audit before you fix. When changing existing behavior, first show the runtime evidence
  (a failing eval, a log line, a reproduced error) before writing the fix.
- Small, reviewable changes. One epic at a time per the build plan.
- Write the eval case before tuning retrieval or prompts, then watch it fail, then fix against it.
- Prefer config and data over hard-coded values. Prices, limits, model IDs, and KB facts are all
  external inputs.
- When uncertain about a provider's current API surface, check the live SDK/docs rather than relying
  on memory — provider APIs drift.

## 6. Out of scope for v1 (do not build unless asked)

App-level auth/SSO (the spec mentions SAML as a *product feature* of TechCorp, not a requirement for
this app — but see the PRD's open question), prompt caching optimization, multi-session persistence
beyond the current session, admin dashboards, KB editing UI, analytics beyond the required usage export.
