"use client";

import { UsageExport } from "@/components/UsageExport";
import { ChartIcon } from "@/components/ui/icons";
import { roundCost } from "@/lib/usage/session";
import type { ContextWindowUsage } from "@/lib/usage/context-window";
import type { MessageUsage, SessionUsage } from "@/lib/usage/types";

type PendingUsage = {
  inputTokens: number;
  inputCost: number;
  model: string;
};

type UsagePanelProps = {
  sessionUsage: SessionUsage;
  pendingUsage: PendingUsage | null;
  contextWindow: ContextWindowUsage | null;
  isStreaming: boolean;
};

function formatUsd(value: number): string {
  return `$${roundCost(value).toFixed(6)}`;
}

function formatTokens(value: number): string {
  return value.toLocaleString();
}

function contextWindowStyles(level: ContextWindowUsage["level"]): {
  container: string;
  bar: string;
  label: string;
} {
  switch (level) {
    case "red":
      return {
        container:
          "border-red-400/30 bg-gradient-to-br from-red-500/15 to-red-900/10",
        bar: "bg-gradient-to-r from-red-400 to-red-500 shadow-red-500/50",
        label: "text-red-300",
      };
    case "amber":
      return {
        container:
          "border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-amber-900/10",
        bar: "bg-gradient-to-r from-amber-400 to-orange-400 shadow-amber-500/50",
        label: "text-amber-300",
      };
    default:
      return {
        container:
          "border-emerald-400/20 bg-gradient-to-br from-emerald-500/10 to-cyan-500/5",
        bar: "bg-gradient-to-r from-emerald-400 to-cyan-400 shadow-emerald-500/40",
        label: "text-emerald-300",
      };
  }
}

function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="stat-card p-3">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
        {label}
      </dt>
      <dd
        className={`mt-1 font-mono text-lg font-semibold tabular-nums ${accent ?? "text-slate-100"}`}
      >
        {value}
      </dd>
    </div>
  );
}

export function UsagePanel({
  sessionUsage,
  pendingUsage,
  contextWindow,
  isStreaming,
}: UsagePanelProps) {
  const hasRows = sessionUsage.messages.length > 0 || pendingUsage !== null;
  const ctxStyles = contextWindow
    ? contextWindowStyles(contextWindow.level)
    : null;

  return (
    <aside className="flex max-h-[32vh] min-h-0 w-full shrink-0 flex-col overflow-hidden border-t border-white/8 lg:max-h-none lg:h-full lg:w-[22rem] lg:border-l lg:border-t-0 xl:w-80">
      <div className="shrink-0 border-b border-white/8 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-indigo-500/10">
            <ChartIcon className="h-4 w-4 text-indigo-300" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Usage</h2>
            <p className="text-[11px] text-slate-500">
              Input cost on start · total on complete
            </p>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-5">
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Session total
          </h3>
          <dl className="mt-3 grid grid-cols-1 gap-2">
            <StatTile
              label="Input tokens"
              value={formatTokens(sessionUsage.totals.inputTokens)}
            />
            <StatTile
              label="Output tokens"
              value={formatTokens(sessionUsage.totals.outputTokens)}
            />
            <StatTile
              label="Estimated cost"
              value={formatUsd(sessionUsage.totals.cost)}
              accent="text-cyan-300"
            />
          </dl>
        </section>

        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Context window
          </h3>
          {contextWindow && ctxStyles ? (
            <div
              className={`mt-3 rounded-xl border px-4 py-3.5 ${ctxStyles.container}`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className={`text-sm font-semibold ${ctxStyles.label}`}>
                  {contextWindow.percent.toFixed(1)}% used
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {formatTokens(contextWindow.usedTokens)} /{" "}
                  {formatTokens(contextWindow.contextWindow)}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/30">
                <div
                  className={`h-full rounded-full shadow-lg transition-all duration-500 ${ctxStyles.bar}`}
                  style={{
                    width: `${Math.min(contextWindow.percent, 100)}%`,
                  }}
                />
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                System prompt + retrieved context + history + current message.
                Amber at 75%, red at 90%.
              </p>
            </div>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center">
              <p className="text-sm text-slate-500">No conversation yet</p>
              <p className="mt-1 text-[11px] text-slate-600">
                Context usage appears after your first message
              </p>
            </div>
          )}
        </section>

        <section className="flex-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Per message
          </h3>
          {hasRows ? (
            <ul className="mt-3 space-y-2">
              {sessionUsage.messages.map((message, index) => (
                <li
                  key={`${message.model}-${index}`}
                  className="rounded-xl border border-white/8 bg-slate-900/40 px-3 py-2.5"
                >
                  <UsageRow message={message} index={index} />
                </li>
              ))}
              {pendingUsage ? (
                <li className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-3 py-2.5">
                  <PendingUsageRow
                    pending={pendingUsage}
                    isStreaming={isStreaming}
                  />
                </li>
              ) : null}
            </ul>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
              <p className="text-sm text-slate-500">No usage data yet</p>
            </div>
          )}
        </section>

        <section className="border-t border-white/8 pt-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Export
          </h3>
          <div className="mt-3">
            {sessionUsage.totals.messageCount > 0 ? (
              <UsageExport usage={sessionUsage} />
            ) : (
              <p className="text-[11px] text-slate-600">
                Send a message to enable CSV / JSON export
              </p>
            )}
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-slate-600">
            Token counts differ across providers — not apples-to-apples when
            comparing models.
          </p>
        </section>
      </div>
    </aside>
  );
}

function UsageRow({
  message,
  index,
}: {
  message: MessageUsage;
  index: number;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-300">
          Turn {index + 1}
        </span>
        <span className="truncate font-mono text-[10px] text-slate-500">
          {message.model}
        </span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-slate-500">Input</dt>
        <dd className="text-right font-mono tabular-nums text-slate-300">
          {formatTokens(message.inputTokens)}
        </dd>
        <dt className="text-slate-500">Output</dt>
        <dd className="text-right font-mono tabular-nums text-slate-300">
          {formatTokens(message.outputTokens)}
        </dd>
        <dt className="text-slate-500">Cost</dt>
        <dd className="text-right font-mono tabular-nums text-cyan-300/90">
          {formatUsd(message.cost)}
        </dd>
        <dt className="text-slate-500">Latency</dt>
        <dd className="text-right font-mono tabular-nums text-slate-400">
          {message.latencyMs} ms
        </dd>
      </dl>
    </>
  );
}

function PendingUsageRow({
  pending,
  isStreaming,
}: {
  pending: PendingUsage;
  isStreaming: boolean;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs font-medium text-indigo-200">
          {isStreaming ? (
            <>
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
              Streaming…
            </>
          ) : (
            "Pending"
          )}
        </span>
        <span className="truncate font-mono text-[10px] text-indigo-300/70">
          {pending.model}
        </span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-indigo-300/60">Input</dt>
        <dd className="text-right font-mono tabular-nums text-indigo-100">
          {formatTokens(pending.inputTokens)}
        </dd>
        <dt className="text-indigo-300/60">Output</dt>
        <dd className="text-right font-mono tabular-nums text-indigo-300/40">
          —
        </dd>
        <dt className="text-indigo-300/60">Cost</dt>
        <dd className="text-right font-mono tabular-nums text-indigo-100">
          {formatUsd(pending.inputCost)}
          <span className="block text-[10px] font-normal text-indigo-300/50">
            input only
          </span>
        </dd>
      </dl>
    </>
  );
}
