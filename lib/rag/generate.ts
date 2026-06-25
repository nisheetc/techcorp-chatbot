import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { generateText, type LanguageModel } from "ai";

import type { ConversationTurn } from "@/lib/eval/types";
import { env } from "@/lib/env";

function resolveGenerationModel(): LanguageModel {
  if (env.providers.anthropicApiKey()) {
    return anthropic("claude-sonnet-4-6");
  }
  if (env.providers.openaiApiKey()) {
    return openai("gpt-5.4");
  }
  if (env.providers.googleGenerativeAiApiKey()) {
    return google("gemini-3.5-flash");
  }
  throw new Error(
    "At least one provider API key is required for answer generation",
  );
}

export async function generateGroundedAnswer(input: {
  systemPrompt: string;
  question: string;
  history?: ConversationTurn[];
}): Promise<string> {
  const messages = [
    ...(input.history ?? []).map((turn) => ({
      role: turn.role as "user" | "assistant",
      content: turn.content,
    })),
    { role: "user" as const, content: input.question },
  ];

  const { text } = await generateText({
    model: resolveGenerationModel(),
    system: input.systemPrompt,
    messages,
    maxOutputTokens: 1024,
  });

  return text.trim();
}
