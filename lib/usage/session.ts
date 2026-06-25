import type { MessageUsage, SessionTotals, SessionUsage } from "./types";

export function computeSessionTotals(messages: MessageUsage[]): SessionTotals {
  let inputTokens = 0;
  let outputTokens = 0;
  let cost = 0;

  for (const message of messages) {
    inputTokens += message.inputTokens;
    outputTokens += message.outputTokens;
    cost += message.cost;
  }

  return {
    inputTokens,
    outputTokens,
    cost: roundCost(cost),
    messageCount: messages.length,
  };
}

export function buildSessionUsage(messages: MessageUsage[]): SessionUsage {
  return {
    messages,
    totals: computeSessionTotals(messages),
  };
}

/** Keep exported totals aligned with per-row cost precision. */
export function roundCost(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}
