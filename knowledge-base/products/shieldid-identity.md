# ShieldID — Identity & Access Management

**Category:** Identity, single sign-on (SSO), and user provisioning

ShieldID is TechCorp's identity platform: SSO, multi-factor authentication, and user lifecycle
provisioning. Unlike the other products (where SSO is a tier feature), SSO is ShieldID's core function,
so SAML 2.0 / OIDC are supported on **all tiers**.

## Pricing tiers

| Tier | Price | MFA | Provisioning | Key inclusions |
|------|-------|-----|--------------|----------------|
| Starter | $4 / user / month | TOTP | Manual | SAML 2.0 + OIDC SSO, basic directory |
| Pro | $7 / user / month | TOTP + push | SCIM | + Conditional access policies, priority support |
| Enterprise | Custom (annual contract) | + Hardware keys (FIDO2) | SCIM + HR-driven | + Audit logs, 99.9% uptime SLA, dedicated CSM, custom data residency |

## SSO & authentication standards

- **SAML 2.0** — supported on **all tiers** (Starter, Pro, Enterprise). ShieldID can act as both IdP
  and SP; SP-initiated and IdP-initiated flows supported.
- **OpenID Connect (OIDC)** — all tiers.
- **SCIM 2.0** provisioning — Pro and Enterprise.
- **MFA** — TOTP all tiers; push on Pro+; FIDO2 hardware keys on Enterprise.

## Features

- SSO across internal and SaaS apps (including the other TechCorp products).
- Conditional access policies (Pro+): device, network, and risk-based rules.
- User lifecycle automation; HR-system-driven provisioning (Enterprise).
- Session management and forced re-authentication.

## Integrations

| Integration | Type | Requirement |
|-------------|------|-------------|
| Any SAML 2.0 SP | SSO | Standard SAML 2.0 metadata exchange |
| Any OIDC client | SSO | OIDC discovery + client credentials |
| Workday / BambooHR | HR provisioning | Vendor API token (Enterprise) |
| Slack, Google Workspace | SSO | Prebuilt SAML/OIDC apps |

## API & authentication

- REST API with OAuth 2.0; admin operations require an admin-scoped token.
- Common errors: **401** (invalid/expired token), **403** (token authenticated but lacks the admin or
  specific scope for the operation; or the operation isn't available on the plan tier), **429** (rate limit).
