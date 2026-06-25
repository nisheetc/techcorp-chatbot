# TechCorp Knowledge Base

This is the **only** source of product truth for the chatbot. Every product fact in an answer must
trace to a file here. The bot must not answer TechCorp-product questions from model priors, and must
say so plainly when an answer isn't here.

## Structure

```
knowledge-base/
  products/                # human-readable prose + tables, one file per product
    insightiq-analytics.md       # Analytics platform (owns the v4.2 release notes)
    flowdesk-support.md          # Support/ticketing platform (owns the SLA matrix)
    syncbridge-integration.md    # Integration / iPaaS platform (owns Salesforce specs)
    shieldid-identity.md         # Identity & access platform (owns SSO/SAML)
    ledgercore-billing.md        # Billing / revenue platform
  capabilities.json        # structured matrix for aggregation/comparison queries
```

## Why two representations

- **`products/*.md`** — prose and tables for single-product factual questions ("what's in v4.2?",
  "does SyncBridge integrate with Salesforce?"). Ingest structure-aware; keep tables intact.
- **`capabilities.json`** — a machine-readable matrix of normalized attributes across all products
  (SSO support, integrations, SLA, pricing tiers, API auth). This powers **aggregation/comparison**
  queries ("which products support SAML 2.0 SSO?") that no single chunk can answer. The two must stay
  consistent — `capabilities.json` is the denormalized summary of facts stated in the product files.

## The five products (one-line each)

- **InsightIQ** — analytics & dashboards. Salesforce as a data source; owns the Analytics module release notes.
- **FlowDesk** — support ticketing & helpdesk. Owns the Priority-level SLA matrix.
- **SyncBridge** — integration platform (iPaaS). Owns the Salesforce connector version requirements.
- **ShieldID** — identity & access management. Native SAML 2.0 / OIDC / SCIM SSO.
- **LedgerCore** — billing, invoicing, revenue recognition.

## Grounding contract

If the retrieved context doesn't contain the answer, the bot says it's not in the knowledge base. It
does not guess versions, prices, SLAs, or integrations. The adversarial cases in `docs/04_EVALS.md`
exist to enforce this.
