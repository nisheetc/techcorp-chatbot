import { KNOWLEDGE_BASE_ID, VECTOR_TOP_K } from "@/lib/kb/config";
import { embedText } from "@/lib/kb/embed";
import { createServiceClient } from "@/lib/supabase/service-client";
import type { RetrievedChunk } from "@/lib/rag/types";

type MatchRow = {
  id: string;
  product: string;
  section: string;
  content: string;
  is_table: boolean;
  similarity: number;
};

export async function vectorSearch(
  query: string,
  productFilter: string | null,
  topK = VECTOR_TOP_K,
): Promise<RetrievedChunk[]> {
  const embedding = await embedText(query);
  const supabase = createServiceClient();

  const { data, error } = await supabase.rpc("match_kb_chunks", {
    query_embedding: embedding,
    match_count: topK,
    filter_product: productFilter,
    kb_id: KNOWLEDGE_BASE_ID,
  });

  if (error) {
    throw error;
  }

  return ((data as MatchRow[] | null) ?? []).map((row) => ({
    id: row.id,
    product: row.product,
    section: row.section,
    content: row.content,
    isTable: row.is_table,
    score: row.similarity,
  }));
}
