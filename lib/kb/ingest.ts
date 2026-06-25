import { readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";

import { parseProductMarkdown } from "@/lib/kb/chunk";
import { KNOWLEDGE_BASE_ID } from "@/lib/kb/config";
import { embedTexts } from "@/lib/kb/embed";
import { createServiceClient } from "@/lib/supabase/service-client";

type CapabilityRow = {
  product: string;
  attribute: string;
  value: Record<string, unknown>;
  knowledge_base_id: string;
};

const SKIP_CAPABILITY_KEYS = new Set(["category"]);

function flattenCapabilities(
  capabilitiesJson: Record<string, unknown>,
): CapabilityRow[] {
  const products = capabilitiesJson.products as Record<
    string,
    Record<string, unknown>
  >;
  const rows: CapabilityRow[] = [];

  for (const [product, attributes] of Object.entries(products)) {
    for (const [attribute, value] of Object.entries(attributes)) {
      if (SKIP_CAPABILITY_KEYS.has(attribute)) {
        continue;
      }
      rows.push({
        product,
        attribute,
        value: value as Record<string, unknown>,
        knowledge_base_id: KNOWLEDGE_BASE_ID,
      });
    }
  }

  return rows;
}

function readProductMarkdownFiles(kbRoot: string) {
  const productsDir = join(kbRoot, "products");
  const files = readdirSync(productsDir).filter((name) => name.endsWith(".md"));

  return files.map((filename) => {
    const slug = basename(filename, ".md");
    const content = readFileSync(join(productsDir, filename), "utf8");
    return { slug, content };
  });
}

export type IngestResult = {
  chunksInserted: number;
  capabilitiesInserted: number;
};

export async function ingestKnowledgeBase(
  kbRoot = join(process.cwd(), "knowledge-base"),
): Promise<IngestResult> {
  const supabase = createServiceClient();

  const markdownFiles = readProductMarkdownFiles(kbRoot);
  const parsedChunks = markdownFiles.flatMap(({ slug, content }) =>
    parseProductMarkdown(slug, content),
  );

  const embeddings = await embedTexts(parsedChunks.map((chunk) => chunk.content));

  const chunkRows = parsedChunks.map((chunk, index) => ({
    id: chunk.id,
    product: chunk.product,
    section: chunk.section,
    content: chunk.content,
    is_table: chunk.isTable,
    embedding: embeddings[index],
    knowledge_base_id: chunk.knowledgeBaseId,
  }));

  const capabilitiesPath = join(kbRoot, "products", "capabilities.json");
  const capabilitiesJson = JSON.parse(
    readFileSync(capabilitiesPath, "utf8"),
  ) as Record<string, unknown>;
  const capabilityRows = flattenCapabilities(capabilitiesJson);

  const { error: deleteChunksError } = await supabase
    .from("kb_chunks")
    .delete()
    .eq("knowledge_base_id", KNOWLEDGE_BASE_ID);
  if (deleteChunksError) {
    throw deleteChunksError;
  }

  const { error: deleteCapabilitiesError } = await supabase
    .from("capabilities")
    .delete()
    .eq("knowledge_base_id", KNOWLEDGE_BASE_ID);
  if (deleteCapabilitiesError) {
    throw deleteCapabilitiesError;
  }

  const { error: insertChunksError } = await supabase
    .from("kb_chunks")
    .insert(chunkRows);
  if (insertChunksError) {
    throw insertChunksError;
  }

  const { error: insertCapabilitiesError } = await supabase
    .from("capabilities")
    .insert(capabilityRows);
  if (insertCapabilitiesError) {
    throw insertCapabilitiesError;
  }

  return {
    chunksInserted: chunkRows.length,
    capabilitiesInserted: capabilityRows.length,
  };
}
