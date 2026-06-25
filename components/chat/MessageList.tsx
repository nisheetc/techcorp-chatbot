"use client";

import { useEffect, useRef } from "react";

import {
  BookIcon,
  BotIcon,
  SparklesIcon,
  UserIcon,
} from "@/components/ui/icons";
import type { SourceChunk } from "@/lib/usage/types";

import type { ChatMessage } from "./types";
import { MessageContent } from "./MessageContent";

const STARTER_PROMPTS = [
  "Which products support SSO via SAML 2.0?",
  "Does SyncBridge integrate with Salesforce? What version is required?",
  "What are the key differences between Pro and Enterprise tiers?",
  "What is the SLA for Priority 1 support tickets?",
];

interface MessageListProps {
  messages: ChatMessage[];
  onSuggest?: (content: string) => void;
  disabled?: boolean;
}

function formatSourceCitation(chunk: SourceChunk): string {
  const section = chunk.section ?? chunk.id.split("#")[1] ?? chunk.id;
  return `${chunk.product} › ${section}`;
}

function shortModelName(modelId: string): string {
  return modelId
    .replace(/^(claude|gpt|gemini)-/, "")
    .replace(/-/g, " ");
}

export function MessageList({
  messages,
  onSuggest,
  disabled = false,
}: MessageListProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    list.scrollTop = list.scrollHeight;
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8">
        <div className="relative mb-8">
          <div className="absolute inset-0 scale-150 rounded-full bg-indigo-500/20 blur-3xl animate-pulse-glow" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500/20 to-cyan-500/10 shadow-xl shadow-indigo-500/10">
            <SparklesIcon className="h-9 w-9 text-indigo-300" />
          </div>
        </div>

        <h2 className="text-center text-xl font-semibold text-slate-100">
          Ask anything about TechCorp products
        </h2>
        <p className="mt-2 max-w-md text-center text-sm leading-relaxed text-slate-400">
          Answers are retrieved from the knowledge base, streamed live, and
          cited so you can verify every claim.
        </p>

        {onSuggest ? (
          <div className="mt-10 w-full max-w-2xl">
            <p className="mb-3 text-center text-xs font-medium uppercase tracking-wider text-slate-500">
              Try a question
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSuggest(prompt)}
                  className="group rounded-xl border border-white/8 bg-white/4 px-4 py-3 text-left text-sm text-slate-300 transition hover:border-indigo-400/30 hover:bg-indigo-500/10 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="line-clamp-2">{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-6"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      {messages.map((message, index) => {
        const isUser = message.role === "user";

        return (
          <article
            key={message.id}
            className={`animate-fade-up flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
            style={{ animationDelay: `${Math.min(index * 40, 200)}ms` }}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isUser
                  ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20"
                  : "border border-white/10 bg-slate-800/80 text-indigo-300"
              }`}
            >
              {isUser ? (
                <UserIcon className="h-4 w-4" />
              ) : (
                <BotIcon className="h-4 w-4" />
              )}
            </div>

            <div
              className={`min-w-0 max-w-[min(85%,42rem)] ${
                isUser ? "items-end" : "items-start"
              } flex flex-col`}
            >
              <p className="mb-1.5 px-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {isUser
                  ? "You"
                  : message.model
                    ? `Assistant · ${shortModelName(message.model)}`
                    : "Assistant"}
              </p>

              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? "rounded-tr-md bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-900/30"
                    : "rounded-tl-md border border-white/10 bg-slate-800/60 text-slate-200 backdrop-blur-sm"
                }`}
              >
                <MessageContent
                  content={message.content}
                  isUser={isUser}
                  streaming={message.streaming}
                />

                {!message.streaming &&
                message.sourceChunks &&
                message.sourceChunks.length > 0 ? (
                  <div className="mt-3 border-t border-white/10 pt-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      <BookIcon className="h-3 w-3" />
                      Sources
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {message.sourceChunks.map((chunk) => (
                        <span
                          key={chunk.id}
                          className="inline-flex items-center rounded-md border border-indigo-400/20 bg-indigo-500/10 px-2 py-0.5 text-xs text-indigo-200"
                        >
                          {formatSourceCitation(chunk)}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </article>
        );
      })}
      </div>
    </div>
  );
}
