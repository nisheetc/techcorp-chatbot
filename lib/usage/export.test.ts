import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildSessionUsage } from "@/lib/usage/session";
import { sessionUsageToCsv, sessionUsageToJson } from "@/lib/usage/export";
import type { MessageUsage } from "@/lib/usage/types";

const sampleMessages: MessageUsage[] = [
  {
    inputTokens: 1200,
    outputTokens: 240,
    cost: 0.0051,
    model: "claude-sonnet-4-6",
    latencyMs: 900,
  },
  {
    inputTokens: 1500,
    outputTokens: 300,
    cost: 0.00675,
    model: "gpt-5.4-mini",
    latencyMs: 1100,
  },
];

describe("session export", () => {
  it("serializes live session usage to CSV with totals row", () => {
    const usage = buildSessionUsage(sampleMessages);
    const csv = sessionUsageToCsv(usage);

    assert.match(csv, /^message_index,model,input_tokens,output_tokens,cost_usd,latency_ms/);
    assert.match(csv, /claude-sonnet-4-6/);
    assert.match(csv, /gpt-5.4-mini/);
    assert.match(csv, /TOTAL,,2700,540,0.01185,/);
  });

  it("serializes live session usage to valid JSON", () => {
    const usage = buildSessionUsage(sampleMessages);
    const parsed = JSON.parse(sessionUsageToJson(usage)) as {
      messages: Array<{ model: string; cost: number }>;
      totals: { inputTokens: number; outputTokens: number; cost: number };
    };

    assert.equal(parsed.messages.length, 2);
    assert.equal(parsed.messages[0]?.model, "claude-sonnet-4-6");
    assert.equal(parsed.totals.inputTokens, 2700);
    assert.equal(parsed.totals.outputTokens, 540);
    assert.equal(parsed.totals.cost, 0.01185);
  });
});
