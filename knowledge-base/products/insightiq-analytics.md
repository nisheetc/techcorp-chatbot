# InsightIQ — Analytics & Dashboards

**Category:** Business analytics and dashboarding
**Current Analytics module version:** v4.2 (released 2026-04-15)

InsightIQ turns operational data into dashboards, metrics, and alerts. It connects to databases,
warehouses, and SaaS sources, lets teams build dashboards and custom metrics, and pushes anomaly and
threshold alerts to Slack and email.

## Pricing tiers

| Tier | Price | Data sources | Retention | Key inclusions |
|------|-------|--------------|-----------|----------------|
| Starter | $49 / user / month | 5 | 90 days | Core dashboards, email support |
| Pro | $99 / user / month | 25 | 12 months | Unlimited dashboards, custom metric builder, anomaly detection, SAML 2.0 SSO, priority support |
| Enterprise | Custom (annual contract) | Unlimited | Unlimited | Everything in Pro + SCIM provisioning, dedicated CSM, 99.9% uptime SLA, audit logs, custom data residency, SSO required |

**Pro vs Enterprise — key differences:** Enterprise removes data-source and retention caps, adds SCIM
user provisioning and audit logging, guarantees a **99.9% uptime SLA**, assigns a dedicated customer
success manager, and supports custom data residency. Pro is billed per seat; Enterprise is a custom
annual contract. SSO is optional on Pro (SAML 2.0) and standard on Enterprise.

## Features

- Drag-and-drop dashboards, shared workspaces, and scheduled report digests.
- **Custom metric builder** (GA since v4.2) for derived metrics without SQL.
- **Anomaly detection** (beta) on time-series metrics.
- Alerting to Slack and email on thresholds and anomalies.
- Export to CSV, Excel (.xlsx), and Parquet.

## Integrations

| Integration | Type | Requirement |
|-------------|------|-------------|
| Salesforce | Data source | Salesforce REST API **v54.0 or later**; OAuth 2.0; read access to reporting objects |
| Snowflake | Data warehouse | Standard JDBC connection; key-pair or OAuth auth |
| PostgreSQL / MySQL | Database | Read-only credentials; TLS recommended |
| Slack | Alert delivery | Slack app install with `chat:write` scope |

> Note: Salesforce here is a **data source** for analytics. For Salesforce as a sync/integration
> endpoint, see SyncBridge.

## SSO & security

- **SAML 2.0 SSO** available on **Pro and Enterprise**.
- **SCIM** provisioning on Enterprise only.
- Audit logs on Enterprise.
- Data encrypted in transit (TLS 1.2+) and at rest (AES-256).

## API & authentication

- REST API with OAuth 2.0 bearer tokens; per-workspace API keys.
- Common errors: **401** (missing/expired token), **403** (authenticated but lacks the required
  scope, or the workspace plan tier doesn't include the endpoint), **429** (rate limit for the tier).

## Release notes — Analytics module

### v4.2 (2026-04-15)
- **Real-time dashboard auto-refresh** — dashboards update live without manual reload.
- **Custom metric builder is now GA** — promoted from beta; supports derived and ratio metrics.
- **Anomaly detection (beta)** — automatic outlier flagging on time-series metrics.
- **New export formats** — Parquet and native Excel (.xlsx) added alongside CSV.
- **Scheduled report digests** — email summaries on a daily/weekly cadence.

### v4.1 (2026-01-20)
- Dashboard templates library; faster query engine for large datasets; dark mode.

### v4.0 (2025-10-08)
- Rebuilt dashboard editor; shared workspaces; Snowflake connector GA.
