# 01 — Product Requirements Document

**Product:** TechCorp Internal Product Knowledge Chatbot
**Status:** Spec for build · **Owner:** CodeShip · **Audience:** Coding agent + reviewer

---

## 1. Problem

TechCorp Solutions (1,200 employees: Sales, Support, Operations, Engineering) sells five SaaS
products, each with its own features, pricing tiers, integration specs, and release notes. Product
knowledge is scattered across wikis, Confluence, PDF manuals, and email threads. The result:

- **Slow** — a single product question takes 10–20 minutes to research.
- **Inconsistent** — different documents give conflicting answers.
- **Inaccessible** — non-technical staff can't find the right document.
- **Costly** — Sales and Support escalate internally for answers that should be self-serve.

Customer-facing employees end up giving inaccurate product information, hurting customer experience
and losing deals.

## 2. Goal

Give every employee a fast, reliable way to ask natural-language questions about TechCorp products
and get accurate, **grounded** answers traceable to the company's own documentation — with the
flexibility to choose between AI providers and full visibility into token usage and cost.

## 3. Users and primary jobs

| User | Role | Primary job-to-be-done |
|------|------|------------------------|
| **Sarah** | Sales Executive | Pricing, feature comparisons, and compatibility answers *during live customer calls* — speed and confidence matter most. |
| **James** | Support Engineer | Detailed technical specs, integration guides, troubleshooting steps — without reading 80-page PDFs. |
| **Nina** | Product Trainer | Onboard new hires with accurate, current product knowledge without manually maintaining decks. |

Design implication: Sarah needs **fast, skimmable, cited** answers (she's on a call). James needs
**depth and exact specs**. Nina needs **trustworthy, current** answers. Citations serve all three —
they're the cheapest trust mechanism, especially for non-technical staff.

## 4. Representative questions (these are also the eval seed set)

1. Key differences between the Pro and Enterprise pricing tiers? *(comparison)*
2. Does [product] integrate with Salesforce? What version is required? *(single-fact + spec)*
3. What new features were released in v4.2 of the Analytics module? *(versioned release notes)*
4. Client is getting a 403 error on the API — what should I check first? *(troubleshooting)*
5. Which products support SSO via SAML 2.0? *(**aggregation across all products**)*
6. What is the SLA for Priority 1 support tickets? *(structured table lookup)*

Questions 5 and 1 are aggregation/comparison queries — see the technical spec for why naive
top-k retrieval fails them and how the capability matrix solves them.

## 5. Functional requirements

### 5.1 Chat experience
- Clean browser-based chat UI; employees type natural-language questions.
- Responses **streamed token-by-token** — no waiting for the full reply.
- **Multi-turn context** maintained within the session.
- **"New Conversation"** button resets to a fresh session.

### 5.2 Knowledge base + grounding
- Mock product knowledge base, **5 products** provided in `knowledge-base/` (spec minimum is 3).
- Answers are **grounded** in the provided documents — no hallucinated product facts.
- If the answer is not in the KB, the bot **says so clearly** rather than guessing.
- Answers surface their **source chunks** so users can verify.

### 5.3 Model switching
- Dropdown to switch between **Claude, OpenAI GPT, and Gemini** at runtime.
- Each option shows **provider name + a brief description** (from `config/models.json`).
- Switching models **preserves the conversation**; the next response uses the newly selected model.
- **Automatic fallback** to a secondary provider if the primary is unavailable (policy in tech spec).

### 5.4 Usage tracking
- **Per message:** input tokens, output tokens, estimated cost.
- **Session running total** for tokens and cost, updated after each turn.
- **Context-window warning** as the conversation approaches the active model's limit:
  amber at **75%**, red at **90%**. Recomputed on model switch (limits differ per model).
- **Export** session usage as **CSV or JSON**.

### 5.5 Backend
- `POST /chat` accepting `{ model, messages[], systemPrompt, knowledgeBaseId }`.
- **RAG:** retrieve relevant knowledge before calling the LLM.
- **Streaming** via SSE; API keys never exposed to the browser.
- Response includes `{ inputTokens, outputTokens, cost, model, latencyMs, sourceChunks }`.
- Graceful handling of **rate limits, auth errors, and model unavailability**.

## 6. Success criteria

A build is successful when:

- All six representative questions return accurate, grounded, cited answers — **including the
  aggregation question (#5), answered completely across all five products.**
- Follow-up questions work (multi-turn) without the user re-stating the product or topic.
- A question with no answer in the KB produces a clear "not in the knowledge base" response,
  not a fabricated one (verified by the adversarial eval set).
- Switching providers mid-conversation preserves history and produces a correct next answer with
  accurate, provider-specific cost.
- Per-message and session usage are correct; the context-window warning fires at the right
  thresholds and recomputes correctly after a model switch.
- A primary-provider outage triggers a clean fallback (verified by simulating unavailability).
- API keys are provably absent from the client bundle.
- Session usage exports to valid CSV and JSON.

## 7. Non-goals (v1)

App-level authentication, prompt-caching cost optimization, cross-session persistence, KB editing UI,
admin analytics, and fine-grained per-user access control are out of scope unless explicitly added.

## 8. Open questions to resolve with the spec owner

1. **App auth.** The brief requires no authentication for the app itself, yet this is an internal
   tool for 1,200 employees with cost tracking. That's a gap worth raising. Recommendation: gate
   behind the company's existing SSO before any real deployment, even if v1 ships without it.
2. **"Estimated cost per message"** is necessarily *post-hoc* for the output side. Confirm the UI
   should show input cost immediately and settle total on completion.
3. **Cross-provider token counts are not comparable** (different tokenizers → different counts and
   costs for identical text). Confirm the usage display makes this clear so "compare models" isn't
   read as apples-to-apples.
4. **Aggregation via structured lookup.** RAG is mandated, but the matrix/aggregation questions are
   better served by a structured capability lookup *alongside* vector retrieval. Confirm this is
   acceptable (it should be — `sourceChunks` can still cite the structured records).
