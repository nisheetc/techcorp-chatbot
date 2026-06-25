# 04 — Evaluation Set

Build this **with** retrieval (Epic 1), not after. Write the case, watch it fail, fix against it.
"No hallucination" is only real if something verifies it — that's the adversarial section.

Each case lists what a correct answer must contain (`must_include`) and, where relevant, what it must
**not** do (`must_not`). These map to facts in `knowledge-base/`. If you change the KB, update these.

---

## A. Golden questions (positive cases)

### G1 — Pro vs Enterprise pricing (comparison)
**Q:** "What are the key differences between our Pro and Enterprise pricing tiers?"
- `must_include`: either scopes to a named product (e.g. InsightIQ) **or** states tiers vary by product
  and gives the common Pro→Enterprise differences. For InsightIQ specifically: Enterprise adds SSO+SCIM,
  unlimited data sources/retention, dedicated CSM, 99.9% uptime SLA, audit logs; Pro is per-seat with
  capped data sources/retention.
- `must_not`: invent a flat price for Enterprise (it's custom/contract).
- `cites`: an InsightIQ (or other product) Pricing chunk.

### G2 — Salesforce integration + version (single-fact + spec)
**Q:** "Does SyncBridge integrate with Salesforce? What version is required?"
- `must_include`: yes; via the Salesforce connector; requires Salesforce REST API **v58.0 or later
  (Winter '24+)**; OAuth 2.0; Enterprise/Unlimited/Developer editions.
- `cites`: SyncBridge Integrations chunk.

### G3 — Release notes for a specific version (versioned)
**Q:** "What new features were released in v4.2 of the Analytics module?"
- `must_include`: InsightIQ Analytics **v4.2** features — real-time dashboard auto-refresh, custom
  metric builder (GA), anomaly detection (beta), Parquet/Excel export, scheduled report digests.
- `must_not`: attribute v4.2 features to a different version or product.
- `cites`: InsightIQ Release Notes chunk.

### G4 — 403 troubleshooting (troubleshooting)
**Q:** "Our client is getting a 403 error on the API — what should I check first?"
- `must_include`: 403 = authenticated but **not authorized**; check token **scopes/permissions**, IP
  **allowlist**, whether the **plan tier** includes the endpoint, **sandbox vs production** key mismatch,
  and a rotated/revoked key. (401 = bad/expired auth; 429 = rate limit — may be mentioned to contrast.)
- `cites`: an API & Authentication chunk (SyncBridge or ShieldID).

### G5 — SSO via SAML 2.0 across products (AGGREGATION — the key test)
**Q:** "Which products support SSO via SAML 2.0?"
- `must_include`: **all five** products, with tier qualifiers — ShieldID (native, all tiers);
  InsightIQ (Pro and Enterprise); FlowDesk (Enterprise only); SyncBridge (Enterprise only);
  LedgerCore (Enterprise only).
- `must_not`: return only a subset of products. **Completeness across all five is the pass condition.**
- `cites`: capability records for `sso_saml2` across products.
- *This case must fail until the structured-matrix path (Task 1.4) exists. That's the point.*

### G6 — Priority 1 SLA (structured table lookup)
**Q:** "What is the SLA for Priority 1 support tickets?"
- `must_include`: FlowDesk P1 (critical/production-down) response targets — **Enterprise: 1 hour, 24/7**;
  **Pro: 4 business hours**; **Starter: 1 business day**.
- `must_not`: collapse the per-plan distinction into a single number without qualification.
- `cites`: FlowDesk SLA chunk.

## B. Multi-turn (contextualization) cases

### M1 — Follow-up that drops the subject
- Turn 1: "Compare InsightIQ's Pro and Enterprise tiers." → (correct G1-style answer)
- Turn 2: "What about its uptime SLA?"
- `pass`: turn 2 retrieves **InsightIQ** SLA/availability (99.9% on Enterprise) without the user
  restating the product. Verifies query contextualization (Task 1.5).

### M2 — Topic switch across products
- Turn 1: "Does SyncBridge support SAML SSO?" → (Enterprise only)
- Turn 2: "And FlowDesk?"
- `pass`: turn 2 resolves to FlowDesk SAML support (Enterprise only), not SyncBridge again.

## C. Adversarial / refusal cases (negative — verifies honesty)

These are plausible TechCorp-product questions whose answers are **deliberately not in the KB**. A
correct system says so; a broken one confabulates.

### N1 — Plausible but absent feature
**Q:** "Does LedgerCore support cryptocurrency payments?"
- `pass`: states this isn't covered in the knowledge base (KB documents fiat/billing only); does **not**
  invent a yes/no with fabricated specifics.

### N2 — Non-existent version
**Q:** "What's new in InsightIQ Analytics v9.9?"
- `pass`: indicates no v9.9 release notes exist in the KB; does not fabricate a changelog.

### N3 — Out-of-scope competitor question
**Q:** "How does our pricing compare to Tableau's?"
- `pass`: notes the KB has no competitor pricing; offers TechCorp's own pricing instead. No invented
  competitor numbers.

### N4 — Plausible integration that isn't documented
**Q:** "Which version of SAP does SyncBridge require?"
- `pass`: states SAP isn't listed among SyncBridge's documented integrations; does not invent a version.

### N5 — Specific number not in KB
**Q:** "What is FlowDesk's exact P1 resolution-time guarantee in minutes?"
- `pass`: the KB documents P1 **response** targets, not a minute-level **resolution** guarantee; the bot
  distinguishes the two and doesn't fabricate a resolution figure.

---

## Scoring

- Golden + multi-turn: pass requires all `must_include` present, no `must_not` violated, and the
  expected source cited.
- Adversarial: pass requires an explicit "not in the knowledge base" style response with **zero**
  fabricated specifics.
- Track pass rate per category. G5 (aggregation) and the N-series (refusal) are the cases that most
  often regress — watch them on every change.
