import {
  getDefaultModelForProvider,
  getModelById,
  getProviderFallbackOrder,
} from "@/lib/models/config";
import { anthropicAdapter } from "@/lib/providers/anthropic";
import { publicErrorMessage, mapProviderError } from "@/lib/providers/errors";
import { googleAdapter } from "@/lib/providers/google";
import { openaiAdapter } from "@/lib/providers/openai";
import type {
  NormalizedEvent,
  NormalizedRequest,
  ProviderAdapter,
} from "@/lib/providers/types";

export type {
  ModelDefinition,
  ModelPricingTier,
} from "@/lib/models/config";
export {
  getDefaultModelId,
  getDefaultModelForProvider,
  getModelById,
  getModels,
  getProviderFallbackOrder,
} from "@/lib/models/config";

const adapters: Record<string, ProviderAdapter> = {
  anthropic: anthropicAdapter,
  openai: openaiAdapter,
  google: googleAdapter,
};

export function getProviderAdapter(providerId: string): ProviderAdapter | null {
  return adapters[providerId] ?? null;
}

export function getAdapterForModel(modelId: string): ProviderAdapter {
  const model = getModelById(modelId);
  if (!model) {
    throw new Error(`Unknown model id: ${modelId}`);
  }

  const adapter = getProviderAdapter(model.provider);
  if (!adapter) {
    throw new Error(`No adapter registered for provider: ${model.provider}`);
  }

  return adapter;
}

export function getFallbackModelChain(requestedModelId: string): string[] {
  const requested = getModelById(requestedModelId);
  if (!requested) {
    throw new Error(`Unknown model id: ${requestedModelId}`);
  }

  const chain: string[] = [requestedModelId];
  const order = getProviderFallbackOrder();
  const startIndex = order.indexOf(requested.provider);

  for (let index = startIndex + 1; index < order.length; index += 1) {
    const provider = order[index];
    const fallbackModel = getDefaultModelForProvider(provider);
    if (fallbackModel && !chain.includes(fallbackModel.id)) {
      chain.push(fallbackModel.id);
    }
  }

  return chain;
}

export type StreamWithFallbackOptions = {
  /** Dev-only: abort after a few deltas to exercise mid-stream restart policy. */
  simulateMidStreamFailure?: boolean;
};

export async function* streamWithFallback(
  request: NormalizedRequest,
  options: StreamWithFallbackOptions = {},
): AsyncGenerator<NormalizedEvent> {
  const chain = getFallbackModelChain(request.modelId);
  const simulateMidStreamFailure = Boolean(options.simulateMidStreamFailure);

  for (let index = 0; index < chain.length; index += 1) {
    const modelId = chain[index];
    const adapter = getAdapterForModel(modelId);
    const available = await adapter.isAvailable();

    if (!available) {
      if (index < chain.length - 1) {
        continue;
      }
      yield {
        type: "error",
        code: "auth_error",
        message: publicErrorMessage("auth_error"),
      };
      return;
    }

    let sentDelta = false;
    let deltaCount = 0;
    let preStreamFailure = false;
    let attemptStarted = false;

    try {
      for await (const event of adapter.stream({ ...request, modelId })) {
        if (
          simulateMidStreamFailure &&
          event.type === "delta" &&
          ++deltaCount >= 3
        ) {
          throw new Error("Simulated mid-stream provider failure");
        }

        if (event.type === "error") {
          if (!sentDelta && index < chain.length - 1) {
            preStreamFailure = true;
            break;
          }
          yield event;
          return;
        }

        if (event.type === "delta") {
          if (!attemptStarted) {
            attemptStarted = true;
            yield { type: "active_model", modelId };
          }
          sentDelta = true;
        }

        if (event.type === "usage" && !attemptStarted) {
          attemptStarted = true;
          yield { type: "active_model", modelId };
        }

        yield event;

        if (event.type === "done") {
          return;
        }
      }

      if (preStreamFailure && index < chain.length - 1) {
        continue;
      }
    } catch (error) {
      if (sentDelta && index < chain.length - 1) {
        yield {
          type: "restart",
          model: chain[index + 1],
          message: `Stream interrupted on ${modelId}; restarting on ${chain[index + 1]}.`,
        };
        continue;
      }

      if (!sentDelta && index < chain.length - 1) {
        continue;
      }

      const code = mapProviderError(error);
      yield {
        type: "error",
        code,
        message: publicErrorMessage(code),
      };
      return;
    }
  }

  yield {
    type: "error",
    code: "unavailable",
    message: publicErrorMessage("unavailable"),
  };
}

/** Non-streaming helper for eval harness and tests. */
export async function callModel(request: NormalizedRequest): Promise<{
  text: string;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
}> {
  let text = "";
  let modelId = request.modelId;
  let inputTokens = 0;
  let outputTokens = 0;

  for await (const event of streamWithFallback(request)) {
    if (event.type === "restart") {
      text = "";
      modelId = event.model;
      continue;
    }
    if (event.type === "delta") {
      text += event.text;
    }
    if (event.type === "usage") {
      inputTokens = event.inputTokens;
      outputTokens = event.outputTokens;
    }
    if (event.type === "error") {
      throw new Error(event.message ?? event.code);
    }
  }

  return { text, modelId, inputTokens, outputTokens };
}
