import type { SourceChunk } from "@/lib/usage/types";

export type NormalizedErrorCode =
  | "rate_limited"
  | "auth_error"
  | "unavailable"
  | "context_overflow";

export type NormalizedEvent =
  | { type: "delta"; text: string }
  | { type: "usage"; inputTokens: number; outputTokens: number }
  | { type: "done" }
  | { type: "error"; code: NormalizedErrorCode; message?: string }
  | {
      type: "restart";
      model: string;
      message: string;
    }
  | {
      /** Emitted when a provider attempt begins producing output. */
      type: "active_model";
      modelId: string;
    };

export type NormalizedRequest = {
  modelId: string;
  systemPrompt: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
};

export interface ProviderAdapter {
  /** Provider key from config (`anthropic` | `openai` | `google`). */
  id: string;
  isAvailable(): Promise<boolean>;
  stream(req: NormalizedRequest): AsyncIterable<NormalizedEvent>;
  countTokens(text: string): number;
}

export type ChatInputUsageEvent = {
  type: "input_usage";
  inputTokens: number;
  inputCost: number;
  contextTokens: number;
  contextWindow: number;
};

export type ChatMetadataEvent = {
  type: "metadata";
  inputTokens: number;
  outputTokens: number;
  cost: number;
  model: string;
  latencyMs: number;
  sourceChunks: SourceChunk[];
  contextTokens: number;
  contextWindow: number;
  /** Set when pre-stream fallback selected a different model than requested. */
  fallbackFrom?: string;
  /** Set when a mid-stream failure triggered a visible restart on another model. */
  restarted?: boolean;
};

export type ChatStreamEvent =
  | NormalizedEvent
  | ChatInputUsageEvent
  | ChatMetadataEvent;

export type ChatRequestBody = {
  model: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  systemPrompt?: string;
  knowledgeBaseId?: string;
};
