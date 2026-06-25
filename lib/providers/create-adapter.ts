import { streamText, type LanguageModel } from "ai";

import { mapProviderError } from "@/lib/providers/errors";
import {
  estimateRequestTokens,
  estimateTokenCount,
} from "@/lib/providers/tokens";
import type {
  NormalizedEvent,
  NormalizedRequest,
  ProviderAdapter,
} from "@/lib/providers/types";

type CreateAdapterOptions = {
  id: string;
  hasApiKey: () => boolean;
  resolveModel: (modelId: string) => LanguageModel;
  streamOptions?: (modelId: string) => Parameters<typeof streamText>[0]["providerOptions"];
};

export function createProviderAdapter(
  options: CreateAdapterOptions,
): ProviderAdapter {
  return {
    id: options.id,

    async isAvailable(): Promise<boolean> {
      return options.hasApiKey();
    },

    countTokens(text: string): number {
      return estimateTokenCount(text);
    },

    async *stream(req: NormalizedRequest): AsyncIterable<NormalizedEvent> {
      const result = streamText({
        model: options.resolveModel(req.modelId),
        system: req.systemPrompt,
        messages: req.messages,
        maxOutputTokens: 4096,
        providerOptions: options.streamOptions?.(req.modelId),
      });

      let outputText = "";
      let inputTokens = 0;
      let outputTokens = 0;
      let usageReported = false;

      try {
        for await (const part of result.fullStream) {
          if (part.type === "text-delta") {
            outputText += part.text;
            yield { type: "delta", text: part.text };
          }

          if (part.type === "finish") {
            inputTokens = part.totalUsage.inputTokens ?? 0;
            outputTokens = part.totalUsage.outputTokens ?? 0;
            usageReported = true;
          }

          if (part.type === "error") {
            throw part.error;
          }
        }
      } catch (error) {
        yield {
          type: "error",
          code: mapProviderError(error),
          message: error instanceof Error ? error.message : undefined,
        };
        return;
      }

      if (!usageReported) {
        inputTokens = estimateRequestTokens({
          systemPrompt: req.systemPrompt,
          messages: req.messages,
        });
        outputTokens = estimateTokenCount(outputText);
      }

      yield { type: "usage", inputTokens, outputTokens };
      yield { type: "done" };
    },
  };
}
