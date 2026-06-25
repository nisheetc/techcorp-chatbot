import type { SourceChunk } from "@/lib/eval/types";

export type RetrievedChunk = SourceChunk & {
  content: string;
  isTable?: boolean;
};

export type CapabilityRecord = {
  product: string;
  attribute: string;
  value: Record<string, unknown>;
};

export type RetrievalResult = {
  route: "vector" | "matrix";
  query: string;
  contextualizedQuery: string;
  productFilter: string | null;
  chunks: RetrievedChunk[];
};

export type MatrixAttribute =
  | "sso_saml2"
  | "pricing_tiers"
  | "support_sla"
  | "uptime_sla"
  | "scim"
  | "integrations"
  | "api_auth";
