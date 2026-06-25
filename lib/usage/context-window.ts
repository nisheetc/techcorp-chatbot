import { getAdapterForModel } from "@/lib/providers/index";
import { countRequestTokens } from "@/lib/providers/tokens";
import { assembleSystemPrompt } from "@/lib/rag/prompt";
import { retrieveContext } from "@/lib/rag/retrieve";
import { getModelById } from "@/lib/models/config";

export type ContextWarningLevel = "ok" | "amber" | "red";

export type ContextWindowUsage = {
  usedTokens: number;
  contextWindow: number;
  percent: number;
  level: ContextWarningLevel;
};

export function getContextWarningLevel(percent: number): ContextWarningLevel {
  if (percent >= 90) {
    return "red";
  }
  if (percent >= 75) {
    return "amber";
  }
  return "ok";
}

export function computeContextWindowUsage(
  usedTokens: number,
  contextWindow: number,
): ContextWindowUsage {
  const percent =
    contextWindow > 0 ? (usedTokens / contextWindow) * 100 : 100;
  return {
    usedTokens,
    contextWindow,
    percent,
    level: getContextWarningLevel(percent),
  };
}

/** Count assembled prompt tokens with the active model's provider tokenizer. */
export function countAssembledPromptTokens(
  modelId: string,
  systemPrompt: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>,
): number {
  const adapter = getAdapterForModel(modelId);
  return countRequestTokens(adapter.countTokens.bind(adapter), {
    systemPrompt,
    messages,
  });
}

export async function measureContextWindowForMessages(
  modelId: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>,
): Promise<ContextWindowUsage> {
  const model = getModelById(modelId);
  if (!model) {
    throw new Error(`Unknown model id: ${modelId}`);
  }

  if (messages.length === 0) {
    return computeContextWindowUsage(0, model.contextWindow);
  }

  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== "user") {
    throw new Error("The last message must be from the user");
  }

  const history = messages.slice(0, -1);
  const retrieval = await retrieveContext({
    question: lastMessage.content,
    history,
  });
  const systemPrompt = assembleSystemPrompt(retrieval.contextText);
  const usedTokens = countAssembledPromptTokens(
    modelId,
    systemPrompt,
    messages,
  );

  return computeContextWindowUsage(usedTokens, model.contextWindow);
}
