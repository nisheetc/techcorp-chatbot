# 03 — Build Plan

Sequenced, agent-executable tasks. Feed Composer **one epic at a time**. Each task has a Definition of
Done (DoD) that is checkable. Build the **eval set (Epic 0) in parallel with Epic 1**, not at the end.

Sequencing rationale: retrieval quality is where the risk and the surprises live, so it goes first.
Provider/streaming, then accounting, then UI, then export. UI last because it's the most
forgiving to iterate and depends on the contracts the earlier epics define.

---

## Epic 0 — Project setup + eval harness (parallel with Epic 1)

**0.1 Scaffold.** Next.js (App Router, TS strict), Tailwind, pnpm, Supabase project with `pgvector`
enabled. Env scaffolding for provider keys (server-only).
*DoD:* app boots; `pgvector` extension installed via migration; no keys in client bundle.

**0.2 Eval harness.** A runner that executes a list of `{question, expectation}` cases against the
retrieval+answer pipeline and reports pass/fail. Seed it from `docs/04_EVALS.md`: the six golden
questions and the adversarial refusal cases.
*DoD:* `pnpm eval` runs all cases and prints a pass/fail table. Cases for aggregation (#5) and
refusal exist and currently fail (nothing built yet) — that's expected and correct.

---

## Epic 1 — Knowledge base ingestion + retrieval

**1.1 Data model + migrations.** Create `kb_chunks` and `capabilities` tables per the tech spec.
*DoD:* migrations apply cleanly; tables exist with the documented columns and the vector index.

**1.2 Structure-aware ingestion.** Script that reads `knowledge-base/products/*.md`, chunks by section,
keeps tables intact (`is_table=true`), embeds prose chunks, and loads `capabilities.json` into
`capabilities`.
*DoD:* running ingestion populates both tables; no table is split across chunks (spot-check the pricing
and SLA sections); chunk IDs follow `product#section`.

**1.3 Vector retrieval.** Embed the query, search `kb_chunks` (filter by product when identifiable),
return top-k with scores and chunk IDs.
*DoD:* single-product factual questions (#2, #3, #4, #6) retrieve the correct chunks; eval cases for
these pass.

**1.4 Structured matrix lookup + intent routing.** A classifier that detects aggregation/comparison
intent and routes those queries to a structured lookup over `capabilities` across all relevant products.
*DoD:* "which products support SAML 2.0 SSO?" (#5) returns **all** qualifying products, not a subset;
the eval case for #5 passes and explicitly checks completeness across all five products.

**1.5 Query contextualization.** Before retrieval on turn > 1, rewrite the latest message into a
standalone query using conversation history.
*DoD:* a two-turn eval ("…Pro vs Enterprise for InsightIQ" → "what about its SLA?") retrieves the
correct product/topic on the follow-up without the user restating either.

**1.6 Grounding + refusal prompt.** Assemble the system prompt (grounding instruction, refusal
instruction, cite-sources instruction, delimited context block).
*DoD:* adversarial eval cases (plausible questions with no KB answer) produce a clear "not in the
knowledge base" response, not a fabricated one. These cases pass.

---

## Epic 2 — Provider abstraction + streaming

**2.1 Provider registry from config.** Load `config/models.json`; expose the model list (id, provider,
label, description, prices, context window, fallback order) to the backend and UI.
*DoD:* models render in the dropdown with provider name + description sourced entirely from config; no
model facts hard-coded.

**2.2 Adapters behind a shared interface.** One adapter each for Claude, OpenAI, Gemini using the Vercel
AI SDK. Each handles correct system-prompt placement, yields normalized events, and reports usage
(with tokenizer-estimate fallback).
*DoD:* each provider streams a normalized event sequence; system prompt is placed correctly per provider;
usage is captured for each.

**2.3 `POST /chat` SSE endpoint.** Wire retrieval (Epic 1) → prompt assembly → adapter → SSE stream →
final metadata event (`inputTokens, outputTokens, cost, model, latencyMs, sourceChunks`).
*DoD:* end-to-end streamed answer with a correct final metadata event; keys provably server-only.

**2.4 Fallback + error mapping.** Pre-stream availability check with clean failover; defined mid-stream
failure behavior (restart-visible or honest error — pick one and implement it); normalized error codes
for rate-limit / auth / unavailable / context-overflow.
*DoD:* simulating primary unavailability before streaming triggers a clean switch to secondary and the
response reports the model that actually answered. Simulating a mid-stream kill produces the defined
behavior, never a spliced answer.

---

## Epic 3 — Usage tracking + cost accounting

**3.1 Cost calculation (tiered-aware).** Implement the cost formula reading per-model prices, applying
the correct pricing band by input size where a model has tiers.
*DoD:* unit tests cover flat-rate and tiered (>threshold) cases; a known token count yields the expected
cost for each provider.

**3.2 Per-message + session usage.** Display per-message input/output tokens and estimated cost (input
immediate, total settles on completion); maintain a session running total updated each turn, with
per-row model labels.
*DoD:* totals equal the sum of per-message values; switching models mid-session keeps the total coherent.

**3.3 Context-window warning.** Compute used tokens against the active model's window (denominator =
system + retrieved context + history + message). Amber ≥75%, red ≥90%. Recompute on model switch.
*DoD:* a long conversation crosses 75% then 90% and the indicator changes color; switching to a
smaller-window model recomputes and can move the conversation into a warning state immediately.

---

## Epic 4 — Chat UI

**4.1 Streaming chat view.** Message list, input box, token-by-token rendering of the streamed answer.
*DoD:* answers appear incrementally; the UI never blocks on the full reply.

**4.2 Session + New Conversation.** Maintain multi-turn history in session; "New Conversation" resets.
*DoD:* follow-ups use prior context; reset clears history and usage totals.

**4.3 Model dropdown.** Provider name + description per option; switching preserves the conversation and
applies to the next response.
*DoD:* switching mid-conversation keeps history and the next answer uses the new model (verified by the
`model` field in the response).

**4.4 Usage panel + source citations.** Per-message tokens/cost, session totals, context-window
indicator, and the `sourceChunks` for each answer ("from: …").
*DoD:* every answer shows its sources; usage panel matches backend metadata.

---

## Epic 5 — Export

**5.1 CSV/JSON export.** Export the session's usage (per-message rows + totals) as CSV and JSON.
*DoD:* both files download; CSV opens cleanly in a spreadsheet; JSON is valid and round-trips the same
numbers shown in the UI.

---

## Final acceptance (maps to PRD §6)

Run the full eval set and manually verify: all six golden questions correct and cited; #5 complete
across all products; multi-turn follow-ups work; adversarial questions refused; mid-conversation provider
switch preserves history with correct per-provider cost; context warning fires and recomputes on switch;
simulated outage falls back cleanly; keys absent from client bundle; CSV+JSON export valid.
