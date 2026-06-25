import { KNOWLEDGE_BASE_ID, PRODUCT_CATALOG } from "@/lib/kb/config";
import { createServiceClient } from "@/lib/supabase/service-client";
import type { CapabilityRecord, RetrievedChunk } from "@/lib/rag/types";

function capabilityChunkId(product: string, attribute: string): string {
  return `capability:${product}:${attribute}`;
}

function formatCapabilityContext(records: CapabilityRecord[]): string {
  return records
    .map((record) => {
      return `[${record.product} · ${record.attribute}]\n${JSON.stringify(record.value, null, 2)}`;
    })
    .join("\n\n");
}

export function capabilityRecordsToChunks(
  records: CapabilityRecord[],
): RetrievedChunk[] {
  return records.map((record) => ({
    id: capabilityChunkId(record.product, record.attribute),
    product: record.product,
    section: record.attribute,
    content: JSON.stringify(record.value),
    score: 1,
  }));
}

export async function lookupCapabilities(
  attribute: string,
): Promise<{ records: CapabilityRecord[]; chunks: RetrievedChunk[] }> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("capabilities")
    .select("product, attribute, value")
    .eq("knowledge_base_id", KNOWLEDGE_BASE_ID)
    .eq("attribute", attribute)
    .order("product");

  if (error) {
    throw error;
  }

  const records = (data ?? []) as CapabilityRecord[];

  if (attribute === "sso_saml2") {
    const expectedProducts = PRODUCT_CATALOG.map((entry) => entry.name);
    const found = new Set(records.map((record) => record.product));
    const missing = expectedProducts.filter((name) => !found.has(name));
    if (missing.length > 0) {
      throw new Error(
        `Incomplete sso_saml2 matrix — missing products: ${missing.join(", ")}`,
      );
    }
  }

  return {
    records,
    chunks: capabilityRecordsToChunks(records),
  };
}

export function buildMatrixContext(records: CapabilityRecord[]): string {
  return formatCapabilityContext(records);
}
