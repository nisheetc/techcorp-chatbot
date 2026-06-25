# FlowDesk — Support Ticketing & Helpdesk

**Category:** Customer support, ticketing, and SLA management

FlowDesk is TechCorp's helpdesk platform: omnichannel ticket intake (email, web form, chat, API),
routing and assignment, SLA tracking, and reporting. It is the system of record for support SLAs.

## Pricing tiers

| Tier | Price | Agents | Channels | Key inclusions |
|------|-------|--------|----------|----------------|
| Starter | $29 / agent / month | Up to 10 | Email, web form | Basic ticketing, business-hours support |
| Pro | $69 / agent / month | Up to 100 | + Live chat, API | Automations, SLA policies, reporting, priority support |
| Enterprise | Custom (annual contract) | Unlimited | All + custom | SAML 2.0 SSO, SCIM, 24/7 support, advanced SLA policies, audit logs, dedicated CSM |

## SLA matrix (response-time targets by priority and support plan)

Targets below are **time-to-first-response**, by ticket priority. "Business hours" means the customer's
configured support hours; Enterprise P1 is 24/7.

| Priority | Definition | Enterprise | Pro | Starter |
|----------|------------|-----------|-----|---------|
| **P1 — Critical** | Production down / major outage, no workaround | **1 hour (24/7)** | **4 business hours** | **1 business day** |
| **P2 — High** | Major function impaired, workaround exists | 4 hours | 8 business hours | 2 business days |
| **P3 — Normal** | Minor issue or question | 1 business day | 2 business days | 3 business days |
| **P4 — Low** | Cosmetic / feature request | 2 business days | 3 business days | 5 business days |

> These are **response** targets. FlowDesk does not publish a fixed minute-level **resolution-time**
> guarantee; resolution is handled as continuous best effort with regular status updates, escalating
> until resolved for P1.

## Features

- Omnichannel intake: email, web form, live chat (Pro+), and REST API.
- Routing rules, round-robin and skills-based assignment.
- SLA policies with breach alerts and escalation.
- CSAT surveys and reporting dashboards.

## Integrations

| Integration | Type | Requirement |
|-------------|------|-------------|
| Slack | Notifications | Slack app with `chat:write` |
| Jira | Issue linking | Jira Cloud REST API v3; OAuth 2.0 |
| Salesforce | Contact sync | via SyncBridge connector (see SyncBridge) |

## SSO & security

- **SAML 2.0 SSO** available on **Enterprise only**.
- SCIM provisioning on Enterprise.
- Audit logs on Enterprise.

## API & authentication

- REST API with API-key or OAuth 2.0 bearer auth.
- Common errors: **401** (bad/expired credential), **403** (key lacks the scope for the endpoint, or
  the plan tier doesn't include API access — API channel is Pro and above), **429** (rate limited).
