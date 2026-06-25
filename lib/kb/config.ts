/** OpenAI text-embedding-3-small — must match supabase migration vector(N). */
export const EMBEDDING_MODEL = "text-embedding-3-small" as const;
export const EMBEDDING_DIMENSION = 1536;
export const KNOWLEDGE_BASE_ID = "techcorp-default";
export const VECTOR_TOP_K = 5;

export const PRODUCT_CATALOG = [
  {
    name: "InsightIQ",
    slug: "insightiq-analytics",
    filename: "insightiq-analytics.md",
    aliases: ["insightiq", "analytics module", "analytics"],
  },
  {
    name: "FlowDesk",
    slug: "flowdesk-support",
    filename: "flowdesk-support.md",
    aliases: ["flowdesk", "helpdesk"],
  },
  {
    name: "SyncBridge",
    slug: "syncbridge-integration",
    filename: "syncbridge-integration.md",
    aliases: ["syncbridge", "ipaas"],
  },
  {
    name: "ShieldID",
    slug: "shieldid-identity",
    filename: "shieldid-identity.md",
    aliases: ["shieldid", "shield id"],
  },
  {
    name: "LedgerCore",
    slug: "ledgercore-billing",
    filename: "ledgercore-billing.md",
    aliases: ["ledgercore", "ledger core"],
  },
] as const;

export type ProductName = (typeof PRODUCT_CATALOG)[number]["name"];
