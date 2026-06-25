"use client";

import { useState } from "react";

import type { ModelDefinition } from "@/lib/models/config";
import { RefreshIcon, SparklesIcon } from "@/components/ui/icons";

import { ChatInput } from "./ChatInput";
import { MessageList } from "./MessageList";
import { UsagePanel } from "./UsagePanel";
import { useChatStream } from "./useChatStream";

interface ChatShellProps {
  models: ModelDefinition[];
  defaultModelId: string;
}

export function ChatShell({ models, defaultModelId }: ChatShellProps) {
  const [selectedModelId, setSelectedModelId] = useState(defaultModelId);
  const {
    messages,
    isStreaming,
    sessionUsage,
    pendingUsage,
    contextWindow,
    sendMessage,
    resetConversation,
  } = useChatStream(selectedModelId);

  const handleSend = (content: string) => {
    void sendMessage(content, selectedModelId);
  };

  return (
    <div className="app-bg relative flex h-full min-h-0 flex-col overflow-hidden">
      <div className="app-grid pointer-events-none absolute inset-0" aria-hidden />

      {/* Slim top bar — title + new chat only */}
      <header className="relative z-10 flex h-14 shrink-0 items-center gap-4 border-b border-white/10 bg-slate-950/50 px-4 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400">
            <SparklesIcon className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-slate-100 sm:text-base">
              TechCorp Knowledge
            </h1>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              Grounded product Q&amp;A
            </p>
          </div>
        </div>

        <div className="flex-1" />

        <button
          type="button"
          onClick={resetConversation}
          disabled={isStreaming}
          className="group flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/5 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
        >
          <RefreshIcon className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-indigo-300" />
          <span className="hidden sm:inline">New chat</span>
          <span className="sm:hidden">New</span>
        </button>
      </header>

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 overflow-hidden lg:flex-row">
        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <MessageList
              messages={messages}
              onSuggest={handleSend}
              disabled={isStreaming}
            />
            <ChatInput
              disabled={isStreaming}
              onSend={handleSend}
              models={models}
              selectedModelId={selectedModelId}
              onModelChange={setSelectedModelId}
            />
          </div>
        </section>

        <UsagePanel
          sessionUsage={sessionUsage}
          pendingUsage={pendingUsage}
          contextWindow={contextWindow}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}
