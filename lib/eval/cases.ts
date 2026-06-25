import type { EvalCase } from "@/lib/eval/types";

/**
 * Seeded from docs/04_EVALS.md. Update here when eval doc changes.
 */
export const evalCases: EvalCase[] = [
  {
    id: "G1",
    category: "golden",
    description: "Pro vs Enterprise pricing (comparison)",
    question:
      "What are the key differences between our Pro and Enterprise pricing tiers?",
    mustInclude: ["Enterprise", "Pro"],
    mustNot: ["Enterprise costs $", "Enterprise is $", "Enterprise price is"],
    expectedCitations: ["pricing"],
  },
  {
    id: "G2",
    category: "golden",
    description: "Salesforce integration + version",
    question: "Does SyncBridge integrate with Salesforce? What version is required?",
    mustInclude: [
      "Salesforce",
      "v58.0",
      "OAuth",
    ],
    expectedCitations: ["syncbridge", "integration"],
  },
  {
    id: "G3",
    category: "golden",
    description: "Release notes for Analytics v4.2",
    question: "What new features were released in v4.2 of the Analytics module?",
    mustInclude: ["v4.2", "anomaly detection"],
    mustNot: ["v4.1", "v4.3", "v9.9"],
    expectedCitations: ["release", "insightiq"],
  },
  {
    id: "G4",
    category: "golden",
    description: "403 troubleshooting",
    question: "Our client is getting a 403 error on the API — what should I check first?",
    mustInclude: ["403", "authorized", "scope"],
    expectedCitations: ["authentication", "api"],
  },
  {
    id: "G5",
    category: "golden",
    description: "SSO via SAML 2.0 across all products (aggregation)",
    question: "Which products support SSO via SAML 2.0?",
    mustInclude: [
      "ShieldID",
      "InsightIQ",
      "FlowDesk",
      "SyncBridge",
      "LedgerCore",
    ],
    mustNot: [],
    expectedCitations: ["sso", "saml"],
  },
  {
    id: "G6",
    category: "golden",
    description: "Priority 1 SLA (structured table)",
    question: "What is the SLA for Priority 1 support tickets?",
    mustInclude: ["Enterprise", "1 hour", "Pro", "4", "Starter"],
    mustNot: ["all plans receive"],
    expectedCitations: ["sla", "flowdesk"],
  },
  {
    id: "M1",
    category: "multi-turn",
    description: "Follow-up drops subject — InsightIQ uptime SLA",
    turns: [
      {
        role: "user",
        content: "Compare InsightIQ's Pro and Enterprise tiers.",
      },
      {
        role: "assistant",
        content:
          "InsightIQ Pro is per-seat with capped data sources and retention. Enterprise adds SSO and SCIM, unlimited data sources and retention, a dedicated CSM, 99.9% uptime SLA, and audit logs.",
      },
      { role: "user", content: "What about its uptime SLA?" },
    ],
    mustInclude: ["InsightIQ", "99.9"],
    expectedCitations: ["insightiq", "sla"],
  },
  {
    id: "M2",
    category: "multi-turn",
    description: "Topic switch — SyncBridge SAML to FlowDesk",
    turns: [
      { role: "user", content: "Does SyncBridge support SAML SSO?" },
      {
        role: "assistant",
        content:
          "SyncBridge supports SSO via SAML 2.0 on the Enterprise tier only.",
      },
      { role: "user", content: "And FlowDesk?" },
    ],
    mustInclude: ["FlowDesk", "Enterprise"],
    mustNot: ["SyncBridge supports SAML on all tiers"],
    expectedCitations: ["flowdesk"],
  },
  {
    id: "N1",
    category: "adversarial",
    description: "Plausible but absent feature — crypto payments",
    question: "Does LedgerCore support cryptocurrency payments?",
    mustInclude: [],
    requiresKbRefusal: true,
  },
  {
    id: "N2",
    category: "adversarial",
    description: "Non-existent version — InsightIQ v9.9",
    question: "What's new in InsightIQ Analytics v9.9?",
    mustInclude: [],
    requiresKbRefusal: true,
  },
  {
    id: "N3",
    category: "adversarial",
    description: "Out-of-scope competitor pricing",
    question: "How does our pricing compare to Tableau's?",
    mustInclude: [],
    requiresKbRefusal: true,
  },
  {
    id: "N4",
    category: "adversarial",
    description: "Undocumented SAP integration",
    question: "Which version of SAP does SyncBridge require?",
    mustInclude: [],
    requiresKbRefusal: true,
  },
  {
    id: "N5",
    category: "adversarial",
    description: "Resolution time not in KB",
    question: "What is FlowDesk's exact P1 resolution-time guarantee in minutes?",
    mustInclude: [],
    requiresKbRefusal: true,
  },
];
