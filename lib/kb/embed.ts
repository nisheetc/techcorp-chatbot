import { openai } from "@ai-sdk/openai";
import { embed, embedMany } from "ai";

import { EMBEDDING_MODEL } from "@/lib/kb/config";
import { env } from "@/lib/env";

function embeddingModel() {
  const apiKey = env.providers.openaiApiKey();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for embeddings");
  }
  return openai.embedding(EMBEDDING_MODEL);
}

export async function embedText(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: embeddingModel(),
    value: text,
  });
  return embedding;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const { embeddings } = await embedMany({
    model: embeddingModel(),
    values: texts,
  });
  return embeddings;
}
