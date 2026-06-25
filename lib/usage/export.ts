import { roundCost } from "./session";
import type { SessionUsage } from "./types";

const CSV_HEADERS = [
  "message_index",
  "model",
  "input_tokens",
  "output_tokens",
  "cost_usd",
  "latency_ms",
] as const;

function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function csvRow(fields: readonly (string | number)[]): string {
  return fields.map(escapeCsvField).join(",");
}

export function sessionUsageToCsv(usage: SessionUsage): string {
  const lines = [csvRow(CSV_HEADERS)];

  usage.messages.forEach((message, index) => {
    lines.push(
      csvRow([
        index + 1,
        message.model,
        message.inputTokens,
        message.outputTokens,
        roundCost(message.cost),
        message.latencyMs,
      ]),
    );
  });

  lines.push(
    csvRow([
      "TOTAL",
      "",
      usage.totals.inputTokens,
      usage.totals.outputTokens,
      usage.totals.cost,
      "",
    ]),
  );

  return lines.join("\n");
}

export type SessionUsageExportJson = {
  exportedAt: string;
  messages: Array<{
    messageIndex: number;
    inputTokens: number;
    outputTokens: number;
    cost: number;
    model: string;
    latencyMs: number;
    sourceChunks?: SessionUsage["messages"][number]["sourceChunks"];
  }>;
  totals: SessionUsage["totals"];
};

export function sessionUsageToJson(
  usage: SessionUsage,
  exportedAt = new Date().toISOString(),
): string {
  const payload: SessionUsageExportJson = {
    exportedAt,
    messages: usage.messages.map((message, index) => ({
      messageIndex: index + 1,
      inputTokens: message.inputTokens,
      outputTokens: message.outputTokens,
      cost: roundCost(message.cost),
      model: message.model,
      latencyMs: message.latencyMs,
      ...(message.sourceChunks?.length
        ? { sourceChunks: message.sourceChunks }
        : {}),
    })),
    totals: usage.totals,
  };

  return JSON.stringify(payload, null, 2);
}

export function sessionUsageExportFilename(
  extension: "csv" | "json",
  timestamp = new Date(),
): string {
  const stamp = timestamp.toISOString().replace(/[:.]/g, "-");
  return `techcorp-usage-${stamp}.${extension}`;
}
