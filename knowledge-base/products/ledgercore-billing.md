# LedgerCore — Billing & Revenue

**Category:** Subscription billing, invoicing, and revenue recognition

LedgerCore handles recurring billing, invoicing, dunning, and revenue recognition for B2B SaaS. It
processes payments through integrated gateways and produces finance-grade revenue reports.

## Pricing tiers

| Tier | Price | Volume | Key inclusions |
|------|-------|--------|----------------|
| Starter | 0.6% of billed volume | Up to $50K / month | Recurring billing, invoicing, card payments |
| Pro | 0.4% of billed volume | Up to $1M / month | + Dunning automation, usage-based billing, multi-currency, priority support |
| Enterprise | Custom (annual contract) | Unlimited | + SAML 2.0 SSO, SCIM, revenue recognition (ASC 606), audit logs, 99.9% uptime SLA, dedicated CSM |

## Features

- Recurring and usage-based billing; proration and mid-cycle changes.
- Invoicing with tax calculation and multi-currency (Pro+).
- Dunning and retry logic for failed payments.
- Revenue recognition compliant with ASC 606 (Enterprise).
- **Payment methods:** credit/debit cards, ACH/bank transfer, and SEPA. (Fiat only.)

## Integrations

| Integration | Type | Requirement |
|-------------|------|-------------|
| Stripe | Payment gateway | Stripe API; restricted key |
| Adyen | Payment gateway | Adyen API credentials |
| QuickBooks / NetSuite | Accounting export | Vendor API token |
| Salesforce | Subscription sync | via SyncBridge connector |

## SSO & security

- **SAML 2.0 SSO** available on **Enterprise only**.
- SCIM provisioning and audit logs on Enterprise.
- PCI-DSS compliant payment handling; encryption in transit and at rest.

## API & authentication

- REST API with OAuth 2.0 bearer tokens; webhook signing for events.
- Common errors: **401** (auth failure), **403** (token lacks scope, or endpoint not in plan tier),
  **429** (rate limit).
