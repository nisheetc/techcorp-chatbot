import { roundCost } from "@/lib/usage/session";
import type { SessionUsage } from "@/lib/usage/types";

type UsageSummaryProps = {
  usage: SessionUsage;
};

export function UsageSummary({ usage }: UsageSummaryProps) {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-2 pr-4 font-semibold">#</th>
              <th className="py-2 pr-4 font-semibold">Model</th>
              <th className="py-2 pr-4 font-semibold">Input</th>
              <th className="py-2 pr-4 font-semibold">Output</th>
              <th className="py-2 pr-4 font-semibold">Cost (USD)</th>
              <th className="py-2 font-semibold">Latency</th>
            </tr>
          </thead>
          <tbody className="text-zinc-700">
            {usage.messages.map((message, index) => (
              <tr key={index} className="border-b border-zinc-100">
                <td className="py-2 pr-4">{index + 1}</td>
                <td className="py-2 pr-4 font-mono text-xs">{message.model}</td>
                <td className="py-2 pr-4 tabular-nums">
                  {message.inputTokens.toLocaleString()}
                </td>
                <td className="py-2 pr-4 tabular-nums">
                  {message.outputTokens.toLocaleString()}
                </td>
                <td className="py-2 pr-4 tabular-nums">
                  ${roundCost(message.cost).toFixed(6)}
                </td>
                <td className="py-2 tabular-nums">{message.latencyMs} ms</td>
              </tr>
            ))}
            <tr className="font-semibold text-zinc-900">
              <td className="py-2 pr-4">Total</td>
              <td className="py-2 pr-4" />
              <td className="py-2 pr-4 tabular-nums">
                {usage.totals.inputTokens.toLocaleString()}
              </td>
              <td className="py-2 pr-4 tabular-nums">
                {usage.totals.outputTokens.toLocaleString()}
              </td>
              <td className="py-2 pr-4 tabular-nums">
                ${usage.totals.cost.toFixed(6)}
              </td>
              <td className="py-2" />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
