# 02 — Technical Specification

This is the architecture and engineering contract. It expands the correctness rules in `AGENTS.md`
into concrete designs. Where the brief is underspecified or subtly impossible as written, this doc
makes the call and explains it.

---

## 1. System overview

```
Browser (chat UI, model dropdown, usage panel)
   │  POST /chat  (SSE)
   ▼
Next.js route handler  ── reads ──►  config/models.json  (IDs, prices, limits)
   │
   ├─ 1. Contextualize query (condense multi-turn → standalone search query)
   ├─ 2. Route: aggregation/comparison? → structured matrix.  else → vector retrieval.
   ├─ 3. Retrieve chunks (pgvector) and/or capability records
   ├─ 4. Assemble prompt: system + grounding context + history + message
   ├─ 5. Call provider via Vercel AI SDK adapter (with fallback)
   ├─ 6. Stream tokens back over SSE
   └─ 7. On completion: finalize usage (tokens, cost, latency), emit sourceChunks
   ▼
Supabase Postgres + pgvector  (chunks, embeddings, capability records)
```

Everything that touches a provider key happens in the route handler. The browser receives tokens and
metadata only.

## 2. The retrieval design (this is where answer quality lives)

Naive "embed the query, fetch top-k chunks, stuff into the prompt" passes a happy-path demo and fails
the questions that matter. Three problems, three deliberate designs.

### 2.1 Aggregation / comparison queries → structured matrix

Questions like *"which products support SAML 2.0 SSO?"* or *"compare Pro vs Enterprise tiers"* need
one fact from **every** product. Top-k similarity is built to find the single most similar passage; it
will return chunks from two or three products and the bot will answer with a confident, partial matrix.

**Design:** maintain a structured capability matrix (`knowledge-base/capabilities.json`, loaded into a
`capabilities` table) as first-class data alongside the prose chunks. A lightweight query classifier
detects matrix/aggregation/comparison intent ("which products…", "compare…", "across…", "do any…") and
routes those queries to a structured lookup over all products. The returned records become the grounding
context and are cited as `sourceChunks` just like text chunks.

Classification can be a cheap heuristic (intent keywords + "is the question about a single product or
all of them?") and/or a fast LLM classification call. Start with the heuristic; add an LLM classifier
only if eval cases demand it.

### 2.2 Multi-turn follow-ups → query contextualization

A follow-up like *"what about the Enterprise tier?"* is a useless retrieval query on its own — no
product, no topic. Re-retrieving on the raw latest message will whiff.

**Design:** before retrieval, run a contextualization step that rewrites the latest user message into
a standalone search query using the conversation so far
(*"Enterprise pricing tier for InsightIQ Analytics"*). This is a small, cheap LLM call (or a templated
condensation). It is **mandatory** for every turn after the first. Retrieve on the contextualized query,
not the raw message.

### 2.3 Tables must survive chunking

The highest-value answers are tabular: pricing tiers, SLA matrices, integration version requirements.
Fixed-size chunking slices a pricing table in half and destroys row/column relationships.

**Design:** structure-aware ingestion. Parse the markdown KB by section; keep tables intact as single
chunks (or extract them into the `capabilities` table as records). Chunk prose separately with modest
overlap. Never split inside a table.

### 2.4 A scale note worth stating

Five products is small — the entire curated KB plausibly fits in a modern long-context window. So RAG
here is genuinely a **cost/latency optimization and a citation mechanism**, not a correctness necessity;
for the aggregation questions, a curated full-context approach would also work. The brief mandates RAG
and `sourceChunks`, so we build it — but keep the architecture honest: retrieval exists to scope context
and produce citations, and the structured matrix exists because similarity search is the wrong tool for
"gather one fact from each product."

### 2.5 Retrieval pipeline (per turn)

1. If turn > 1: contextualize → standalone query.
2. Classify intent: single-product factual vs. aggregation/comparison.
3. Aggregation/comparison → structured lookup over `capabilities` (all relevant products).
   Single-product factual → embed query, vector search `chunks` (filter by product when identifiable),
   return top-k (start k=5, tune against evals).
4. Assemble grounding context from returned records/chunks. Preserve product attribution.
5. Carry chunk identifiers through so the response can return `sourceChunks`.

## 3. Grounding and refusal

"No hallucination" is a calibration goal, not a boolean. Achieve it in four layers:

1. **Ground** every answer in retrieved context.
2. **Cite** — return `sourceChunks` and surface them in the UI (e.g. "from: insightiq-analytics.md ›
   Pricing").
3. **Refuse honestly** — the system prompt instructs the model to answer only from the provided context
   and to say plainly when the context doesn't contain the answer. No filling from priors.
4. **Eval** — the adversarial set in `docs/04_EVALS.md` verifies refusal actually happens.

System prompt must include, at minimum: the grounding instruction, the refusal instruction, an
instruction to cite sources, and the assembled context block clearly delimited from the conversation.

## 4. Provider abstraction

Three providers means a normalization layer, or the code rots into `if (model === ...)` branches.
Use the Vercel AI SDK as the base; wrap each provider in an adapter behind a shared interface.

### 4.1 What differs across providers (and bites you)

- **System prompt placement.** Claude: top-level `system`. OpenAI: a system-role message in the array.
  Gemini: `systemInstruction`. The normalized request carries `systemPrompt` as a distinct field
  (matching the `POST /chat` contract); each adapter places it correctly.
- **Streaming event shapes** differ per provider. Adapters yield a single normalized event type:
  `{type:'delta', text}` · `{type:'usage', inputTokens, outputTokens}` · `{type:'done'}` ·
  `{type:'error', code}`.
- **Usage reporting differs.** Claude returns token counts in message/stop events. OpenAI omits usage
  from streams unless you opt in (stream usage option). Gemini returns `usageMetadata`. Each adapter
  knows where to find usage; if a stream doesn't surface it, fall back to a tokenizer estimate.
- **Tokenizers differ.** The same text is a different token count on each provider, so counts and costs
  are **not comparable across providers**. Surface this in the UI rather than implying parity.

### 4.2 Shared interface (illustrative)

```ts
interface ProviderAdapter {
  id: string;                         // matches a key in config/models.json
  isAvailable(): Promise<boolean>;    // cheap pre-flight (auth + reachability)
  stream(req: NormalizedRequest): AsyncIterable<NormalizedEvent>;
  countTokens(text: string): number;  // provider tokenizer or best-effort estimate
}

interface NormalizedRequest {
  modelId: string;
  systemPrompt: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  // grounding context is merged into systemPrompt or a leading context block by the caller
}
```

### 4.3 Fallback policy (must be explicit)

- **Pre-stream failover (clean):** call `isAvailable()` (or catch the first connect error) before any
  token is sent. If the primary is unavailable, transparently switch to the configured secondary and
  proceed. This is the normal, invisible-to-user path.
- **Mid-stream failure (ugly — define it):** if the stream dies after tokens have already been sent to
  the browser, do **not** splice a second model's continuation onto the first. Either (a) restart the
  answer on the secondary and tell the UI it's restarting, or (b) end with an honest error event. A
  half-answer from model A welded to a half-answer from model B is worse than an error.
- Fallback order is configured (e.g. Claude → OpenAI → Gemini). The response always reports the model
  that actually produced the answer.

### 4.4 Error handling

Map provider errors to normalized error codes the UI can act on: `rate_limited` (back off / suggest
retry), `auth_error` (config problem — log server-side, generic message to user), `unavailable`
(trigger fallback), `context_overflow` (shouldn't happen if the warning works, but handle it). Never
leak provider internals or keys in error responses.

## 5. Usage and cost accounting

### 5.1 Cost is post-hoc for output

You cannot count output tokens before generating them, so per-message **output** cost is only known on
stream completion. **Input** cost is known upfront (you have the assembled prompt). UI: show input cost
immediately; settle the total when the message completes. Do not display a fabricated mid-stream output cost.

### 5.2 Cost formula

```
cost = (inputTokens  / 1_000_000) * model.inputPricePerMTok
     + (outputTokens / 1_000_000) * model.outputPricePerMTok
```

Prices come from `config/models.json`. **Watch tiered pricing:** some models change price above a
context threshold (e.g. Gemini 3.1 Pro charges more above 200K input tokens). The cost function must
read the model's pricing *tiers* and apply the right band by input size — not assume a flat rate.

### 5.3 Session totals

Maintain a running total of input tokens, output tokens, and cost for the session, updated after each
turn. Because providers can be switched mid-session, the running total is a sum across heterogeneous
models — label per-message rows with the model used so the total is interpretable.

### 5.4 Context-window warning (the subtle one)

The active model's window comes from `config/models.json`. The warning denominator is the **assembled
prompt**: system prompt + retrieved grounding context + conversation history + current message — not
just the visible chat. Two consequences the brief misses:

- **Recompute on model switch.** The same conversation may be 60% of one model's window and 95% of
  another's. When the user changes models, recount against the new model's limit immediately.
- **Tokenizers differ**, so the token count of an identical prompt isn't the same across providers.
  Use the active provider's tokenizer (or its best estimate) for the count.

Thresholds: amber ≥ 75%, red ≥ 90% of the active model's context window.

## 6. API contract

### `POST /chat`

Request:
```json
{
  "model": "claude-sonnet-4-6",
  "messages": [{ "role": "user", "content": "..." }],
  "systemPrompt": "…optional override; default grounding prompt used if absent…",
  "knowledgeBaseId": "techcorp-default"
}
```

Response: an SSE stream of normalized events, terminating with a final metadata event:
```json
{
  "inputTokens": 1234,
  "outputTokens": 567,
  "cost": 0.0123,
  "model": "claude-sonnet-4-6",
  "latencyMs": 842,
  "sourceChunks": [
    { "id": "insightiq-analytics#pricing", "product": "InsightIQ", "section": "Pricing", "score": 0.83 }
  ]
}
```

`model` in the response is the model that actually answered (may differ from the request if fallback
fired). `cost` is final (post-completion). `sourceChunks` includes structured capability records when
the matrix path was used.

## 7. Data model (Supabase / Postgres + pgvector)

```sql
-- prose + tabular content from knowledge-base/products/*.md
create table kb_chunks (
  id            text primary key,        -- e.g. 'insightiq-analytics#pricing'
  product       text not null,
  section       text not null,           -- 'Overview' | 'Pricing' | 'Integrations' | ...
  content       text not null,
  is_table      boolean default false,   -- table chunks kept intact
  embedding     vector(1536),            -- dimension per chosen embedding model
  knowledge_base_id text not null default 'techcorp-default'
);
create index on kb_chunks using ivfflat (embedding vector_cosine_ops);

-- structured matrix for aggregation/comparison queries (from capabilities.json)
create table capabilities (
  product       text not null,
  attribute     text not null,           -- 'sso_saml2' | 'salesforce_integration' | 'sla_p1' | ...
  value         jsonb not null,
  knowledge_base_id text not null default 'techcorp-default',
  primary key (product, attribute, knowledge_base_id)
);
```

Ingestion scripts (`lib/kb/`) read `knowledge-base/`, chunk structure-aware, embed prose chunks, and
load `capabilities.json` into `capabilities`. Embedding model choice is the agent's call (any current
embedding model with a documented dimension); record the dimension in the migration.

## 8. Streaming transport

SSE from a Next.js route handler. Event stream carries normalized events (deltas, then a final metadata
event). One-directional token push doesn't need WebSocket; choosing WS would add bidirectional plumbing
for no benefit here. Keys stay server-side by construction — all provider calls happen in the handler.

## 9. Decisions log (so reviewers see the "why")

- **RAG + structured matrix, not RAG alone** — aggregation questions need all-products coverage.
- **Query contextualization mandatory** — multi-turn + RAG collide without it.
- **SSE, not WebSocket** — one-directional streaming.
- **Vercel AI SDK** — collapses streaming normalization and unified messages across all three providers;
  it does *not* solve the cost table or tokenizer differences, which stay ours.
- **Cost post-hoc for output; tiered pricing aware** — output tokens unknowable in advance; some models
  price by context band.
- **Per-model context limits, recomputed on switch** — limits and tokenizers differ by provider.
