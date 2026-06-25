# TechCorp Product Knowledge Chatbot

Internal employee chatbot that answers natural-language questions about TechCorp's
product suite, grounded in the company's own product documentation via
Retrieval-Augmented Generation (RAG), with runtime switching across Claude,
OpenAI, and Gemini and per-message token/cost accounting.

This repository is the **specification and knowledge package** for an agentic build
(Cursor / Composer 2.5). It contains no application code yet — Composer generates the
app against these docs.

---

## How to use this package with Composer 2.5

1. Open this folder as the workspace root in Cursor.
2. `AGENTS.md` (root) is the always-on operating contract. Composer reads it on every task.
3. Build in the order defined in `docs/03_BUILD_PLAN.md`. Each task there is self-contained
   with explicit acceptance criteria. Feed them to Composer one epic at a time, not all at once.
4. The knowledge base in `knowledge-base/` is real, buildable content — point the ingestion
   pipeline at it. Do not invent product facts; everything the bot answers must trace to these files.
5. `config/models.json` is the single source of truth for model IDs, pricing, and context limits.
   Never hard-code these values anywhere in app code.

## Document index

| File | Purpose | Read when |
|------|---------|-----------|
| `AGENTS.md` | Operating rules for the coding agent (stack, conventions, guardrails) | Always |
| `docs/01_PRD.md` | What we're building and why; users, scope, success criteria | Before any work |
| `docs/02_TECHNICAL_SPEC.md` | Architecture, RAG design, provider abstraction, API contracts, data model | Before backend work |
| `docs/03_BUILD_PLAN.md` | Sequenced, agent-executable tasks with Definition of Done | To pick the next task |
| `docs/04_EVALS.md` | Golden question set + adversarial refusal cases; build this first | Alongside retrieval |
| `config/models.json` | Model registry: IDs, prices, context windows, descriptions | Provider + cost work |
| `knowledge-base/` | Mock product docs (5 products) + structured capability matrix | Ingestion + retrieval |

## Recommended build order (summary)

The full plan lives in `docs/03_BUILD_PLAN.md`. In short:

1. **KB ingestion + retrieval** (where answer quality lives — do this first)
2. **Provider abstraction + streaming** (normalize Claude/OpenAI/Gemini behind one interface)
3. **Usage tracking + cost accounting** (per-message and session totals, context-window warnings)
4. **Chat UI** (streaming, history, model dropdown, new conversation, usage display)
5. **Export** (CSV / JSON of session usage)

Build the **eval set (`docs/04_EVALS.md`) in parallel with retrieval**, not at the end —
it catches the aggregation and multi-turn failures before they hide in a demo.

## Default stack

Next.js (App Router) · Supabase Postgres + pgvector · Vercel AI SDK for provider
normalization · SSE streaming via route handlers · TypeScript throughout. Rationale and
alternatives are in `docs/02_TECHNICAL_SPEC.md`.

## A note on freshness

`config/models.json` pricing and context windows were verified against provider docs on
**2026-06-24**. These numbers move. Re-verify against each provider's live pricing page at
build time before committing the config. See the file's `_meta` block for source URLs.
