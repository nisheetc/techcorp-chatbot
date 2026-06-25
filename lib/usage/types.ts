/** Mirrors POST /chat final metadata event (docs/02_TECHNICAL_SPEC §6). */
export type SourceChunk = {
  id: string;
  product: string;
  section?: string;
  score?: number;
};

/** Per-assistant-message usage from a completed chat turn. */
export type MessageUsage = {
  inputTokens: number;
  outputTokens: number;
  cost: number;
  model: string;
  latencyMs: number;
  sourceChunks?: SourceChunk[];
};

export type SessionTotals = {
  inputTokens: number;
  outputTokens: number;
  cost: number;
  messageCount: number;
};

export type SessionUsage = {
  messages: MessageUsage[];
  totals: SessionTotals;
};
