import type { ConversationTurn } from "@/lib/eval/types";
import { contextualizeQuery } from "@/lib/rag/contextualize";
import {
  detectMatrixAttribute,
  detectProductFilter,
  routeRetrieval,
} from "@/lib/rag/intent";
import {
  buildMatrixContext,
  lookupCapabilities,
} from "@/lib/rag/matrix-lookup";
import type { RetrievalResult } from "@/lib/rag/types";
import { vectorSearch } from "@/lib/rag/vector-search";

export async function retrieveContext(input: {
  question: string;
  history?: ConversationTurn[];
}): Promise<RetrievalResult & { contextText: string }> {
  const contextualizedQuery = await contextualizeQuery(
    input.question,
    input.history,
  );

  const productFilter = detectProductFilter(contextualizedQuery);
  const route = routeRetrieval(contextualizedQuery, productFilter);

  if (route === "matrix") {
    const attribute =
      detectMatrixAttribute(contextualizedQuery) ?? "pricing_tiers";
    const { records, chunks } = await lookupCapabilities(attribute);

    return {
      route,
      query: input.question,
      contextualizedQuery,
      productFilter,
      chunks,
      contextText: buildMatrixContext(records),
    };
  }

  const chunks = await vectorSearch(contextualizedQuery, productFilter);
  const contextText = chunks
    .map(
      (chunk) =>
        `[${chunk.product} · ${chunk.section} · ${chunk.id}]\n${chunk.content}`,
    )
    .join("\n\n");

  return {
    route,
    query: input.question,
    contextualizedQuery,
    productFilter,
    chunks,
    contextText,
  };
}
