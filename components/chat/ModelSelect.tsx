"use client";

import type { ModelDefinition } from "@/lib/models/config";
import { ChevronDownIcon } from "@/components/ui/icons";

interface ModelSelectProps {
  models: ModelDefinition[];
  value: string;
  onChange: (modelId: string) => void;
  disabled?: boolean;
}

function providerDotClass(provider: string): string {
  switch (provider) {
    case "anthropic":
      return "bg-orange-400";
    case "openai":
      return "bg-emerald-400";
    case "google":
      return "bg-blue-400";
    default:
      return "bg-slate-400";
  }
}

export function ModelSelect({
  models,
  value,
  onChange,
  disabled = false,
}: ModelSelectProps) {
  const selected =
    models.find((model) => model.id === value) ?? models[0] ?? null;

  return (
    <div className="relative inline-flex min-w-0 max-w-full">
      <label htmlFor="model-select" className="sr-only">
        Model
      </label>
      <span
        aria-hidden
        className={`pointer-events-none absolute left-2.5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full ${providerDotClass(selected?.provider ?? "")}`}
      />
      <select
        id="model-select"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        title={selected?.description}
        className="max-w-[14rem] appearance-none truncate rounded-lg border border-transparent bg-transparent py-1.5 pl-7 pr-7 text-xs font-medium text-slate-400 transition hover:border-white/10 hover:bg-white/5 hover:text-slate-200 focus:border-indigo-400/40 focus:bg-white/5 focus:text-slate-100 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:max-w-[16rem] sm:text-sm"
      >
        {models.map((model) => (
          <option
            key={model.id}
            value={model.id}
            className="bg-slate-900 text-slate-100"
            title={model.description}
          >
            {model.displayName}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}
