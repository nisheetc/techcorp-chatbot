# SyncBridge — Integration Platform (iPaaS)

**Category:** Integration / data sync between SaaS systems

SyncBridge connects SaaS applications with prebuilt connectors and field-level mapping, running
scheduled and real-time syncs with retry and conflict handling. It is the system of record for
TechCorp's integration connector specifications.

## Pricing tiers

| Tier | Price | Connectors | Sync frequency | Key inclusions |
|------|-------|-----------|----------------|----------------|
| Starter | $79 / month | 3 active | Every 15 min | Prebuilt connectors, field mapping |
| Pro | $199 / month | 15 active | Every 1 min | Real-time webhooks, transformation rules, priority support |
| Enterprise | Custom (annual contract) | Unlimited | Real-time | SAML 2.0 SSO, SCIM, dedicated IP allowlisting, audit logs, 99.9% uptime SLA, dedicated CSM |

## Connectors & integrations

| Connector | Direction | Requirement |
|-----------|-----------|-------------|
| **Salesforce** | Bi-directional | Salesforce REST API **v58.0 or later (Winter '24+)**; OAuth 2.0 connected app; Enterprise, Unlimited, or Developer edition |
| HubSpot | Bi-directional | HubSpot API v3; private-app token |
| NetSuite | Bi-directional | SuiteTalk REST; token-based auth (TBA) |
| Stripe | Inbound | Stripe API; restricted key with read scope |
| Slack | Outbound | Slack app with `chat:write` |

> **Documented integrations are the list above.** SAP, Oracle EBS, and other ERPs are **not** currently
> supported connectors.

### Salesforce connector details
- **Required API version:** Salesforce REST API **v58.0 or later** (Winter '24 release or newer).
- **Auth:** OAuth 2.0 via a Salesforce connected app (authorization-code flow).
- **Editions:** Enterprise, Unlimited, or Developer (editions that expose the REST API).
- **Objects:** standard and custom objects; field-level mapping with type coercion.

## SSO & security

- **SAML 2.0 SSO** available on **Enterprise only**.
- SCIM provisioning and dedicated IP allowlisting on Enterprise.

## API & authentication — troubleshooting

SyncBridge's REST API uses OAuth 2.0 bearer tokens (and scoped API keys for server-to-server).

**Common HTTP errors:**
- **401 Unauthorized** — missing, malformed, or expired token. Re-authenticate / refresh the token.
- **403 Forbidden** — the request authenticated but is **not authorized**. Check, in order:
  1. **Token scopes / permissions** — does the token grant the scope the endpoint requires?
  2. **IP allowlist** — on Enterprise, is the caller's IP on the workspace allowlist?
  3. **Plan tier** — does the plan include this endpoint/connector? (Some endpoints are Pro+/Enterprise.)
  4. **Environment mismatch** — is a **sandbox** key being used against **production** (or vice versa)?
  5. **Rotated/revoked key** — was the key recently rotated or revoked?
- **429 Too Many Requests** — rate limit for the tier; back off and retry with exponential delay.
