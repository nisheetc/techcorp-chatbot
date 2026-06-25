import type { PipelineInput, PipelineResult } from "@/lib/eval/types";
import { callModel } from "@/lib/providers/index";
import { assembleSystemPrompt } from "@/lib/rag/prompt";
import { retrieveContext } from "@/lib/rag/retrieve";

const EVAL_MODEL_ID = process.env.EVAL_MODEL_ID ?? "claude-sonnet-4-6";

export async function runEvalPipeline(
  input: PipelineInput,
): Promise<PipelineResult> {
  const retrieval = await retrieveContext({
    question: input.question,
    history: input.history,
  });

  const systemPrompt = assembleSystemPrompt(retrieval.contextText);
  const messages = [
    ...(input.history ?? []).map((turn) => ({
      role: turn.role,
      content: turn.content,
    })),
    { role: "user" as const, content: input.question },
  ];

  const result = await callModel({
    modelId: EVAL_MODEL_ID,
    systemPrompt,
    messages,
  });

  return {
    answer: result.text,
    sourceChunks: retrieval.chunks.map((chunk) => ({
      id: chunk.id,
      product: chunk.product,
      section: chunk.section,
      score: chunk.score,
    })),
  };
}
