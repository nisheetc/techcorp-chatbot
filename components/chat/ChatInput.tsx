"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";

import type { ModelDefinition } from "@/lib/models/config";
import { SendIcon } from "@/components/ui/icons";

import { ModelSelect } from "./ModelSelect";

interface ChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
  models: ModelDefinition[];
  selectedModelId: string;
  onModelChange: (modelId: string) => void;
}

export function ChatInput({
  onSend,
  disabled = false,
  models,
  selectedModelId,
  onModelChange,
}: ChatInputProps) {
  const [value, setValue] = useState("");

  function submit() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  const canSend = !disabled && value.trim().length > 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="shrink-0 border-t border-white/8 bg-slate-900/40 px-4 py-3 sm:px-6 sm:py-4"
    >
      <div className="mx-auto w-full max-w-3xl">
        <div className="glow-ring rounded-2xl border border-white/10 bg-slate-950/70 shadow-lg shadow-black/20 backdrop-blur-sm transition focus-within:border-indigo-400/40">
          <label htmlFor="chat-input" className="sr-only">
            Message
          </label>
          <textarea
            id="chat-input"
            rows={2}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about pricing, integrations, SLAs, troubleshooting…"
            disabled={disabled}
            className="block w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />

          <div className="flex items-center justify-between gap-2 border-t border-white/5 px-2 py-1.5">
            <ModelSelect
              models={models}
              value={selectedModelId}
              onChange={onModelChange}
              disabled={disabled}
            />

            <button
              type="submit"
              disabled={!canSend}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:shadow-none"
              aria-label="Send message"
            >
              <SendIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] text-slate-600">
          Model applies to your next message ·{" "}
          <kbd className="rounded border border-white/10 bg-white/5 px-1 py-0.5 font-mono text-[10px] text-slate-500">
            Enter
          </kbd>{" "}
          to send
        </p>
      </div>
    </form>
  );
}
