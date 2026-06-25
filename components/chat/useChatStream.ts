"use client";

import { useCallback, useEffect, useState } from "react";

import {
  computeContextWindowUsage,
  type ContextWindowUsage,
} from "@/lib/usage/context-window";
import { buildSessionUsage } from "@/lib/usage/session";
import type { MessageUsage, SessionUsage } from "@/lib/usage/types";

import type { ChatMessage } from "./types";

type PendingUsage = {
  inputTokens: number;
  inputCost: number;
  model: string;
};

type StreamHandlers = {
  onInputUsage: (payload: {
    inputTokens: number;
    inputCost: number;
    model: string;
    contextWindow: ContextWindowUsage;
  }) => void;
  onDelta: (text: string) => void;
  onRestart: (model: string, message: string) => void;
  onError: (message: string) => void;
  onComplete: (metadata: MessageUsage & { contextWindow: ContextWindowUsage }) => void;
};

async function parseApiError(response: Response, fallback: string): Promise<string> {
  const text = await response.text();
  if (!text) {
    return fallback;
  }

  try {
    const payload = JSON.parse(text) as { error?: string };
    return payload.error ?? fallback;
  } catch {
    return text;
  }
}

async function readChatStream(
  response: Response,
  modelId: string,
  handlers: StreamHandlers,
): Promise<void> {
  if (!response.ok) {
    throw new Error(
      await parseApiError(response, `Chat request failed (${response.status})`),
    );
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("Streaming response body is missing");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const line = frame.trim();
      if (!line.startsWith("data: ")) {
        continue;
      }

      const payload = JSON.parse(line.slice(6)) as {
        type: string;
        text?: string;
        model?: string;
        message?: string;
        inputTokens?: number;
        inputCost?: number;
        outputTokens?: number;
        cost?: number;
        latencyMs?: number;
        contextTokens?: number;
        contextWindow?: number;
        sourceChunks?: MessageUsage["sourceChunks"];
      };

      if (payload.type === "input_usage") {
        const usedTokens = payload.contextTokens ?? payload.inputTokens ?? 0;
        const limit = payload.contextWindow ?? 0;
        handlers.onInputUsage({
          inputTokens: payload.inputTokens ?? usedTokens,
          inputCost: payload.inputCost ?? 0,
          model: modelId,
          contextWindow: computeContextWindowUsage(usedTokens, limit),
        });
      }

      if (payload.type === "delta" && payload.text) {
        handlers.onDelta(payload.text);
      }

      if (payload.type === "restart" && payload.model) {
        handlers.onRestart(
          payload.model,
          payload.message ?? "Restarting on a fallback model…",
        );
      }

      if (payload.type === "error") {
        handlers.onError(payload.message ?? "The chat request failed.");
        return;
      }

      if (payload.type === "metadata") {
        const usedTokens = payload.contextTokens ?? payload.inputTokens ?? 0;
        const limit = payload.contextWindow ?? 0;

        handlers.onComplete({
          inputTokens: payload.inputTokens ?? 0,
          outputTokens: payload.outputTokens ?? 0,
          cost: payload.cost ?? 0,
          model: payload.model ?? modelId,
          latencyMs: payload.latencyMs ?? 0,
          sourceChunks: payload.sourceChunks,
          contextWindow: computeContextWindowUsage(usedTokens, limit),
        });
      }
    }
  }
}

async function fetchContextWindowUsage(
  modelId: string,
  messages: ChatMessage[],
): Promise<ContextWindowUsage | null> {
  if (messages.length === 0) {
    return null;
  }

  const response = await fetch("/api/usage/context-window", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: modelId,
      messages: messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    }),
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as ContextWindowUsage;
}

const emptySessionUsage = buildSessionUsage([]);

export function useChatStream(selectedModelId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sessionUsage, setSessionUsage] =
    useState<SessionUsage>(emptySessionUsage);
  const [pendingUsage, setPendingUsage] = useState<PendingUsage | null>(null);
  const [contextWindow, setContextWindow] = useState<ContextWindowUsage | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;

    if (messages.length === 0) {
      setContextWindow(null);
      return;
    }

    if (isStreaming) {
      return;
    }

    void fetchContextWindowUsage(selectedModelId, messages).then((usage) => {
      if (!cancelled) {
        setContextWindow(usage);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [messages, selectedModelId, isStreaming]);

  const sendMessage = useCallback(
    async (content: string, modelId: string) => {
      const trimmed = content.trim();
      if (!trimmed || isStreaming) {
        return;
      }

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
      };

      const assistantId = crypto.randomUUID();
      const pendingAssistant: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        streaming: true,
      };

      const nextMessages = [...messages, userMessage, pendingAssistant];
      setMessages(nextMessages);
      setIsStreaming(true);
      setPendingUsage(null);

      try {
        await readChatStream(
          await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: modelId,
              messages: nextMessages
                .filter((message) => message.id !== assistantId)
                .map((message) => ({
                  role: message.role,
                  content: message.content,
                })),
            }),
          }),
          modelId,
          {
            onInputUsage: ({ inputTokens, inputCost, model, contextWindow: nextContextWindow }) => {
              setPendingUsage({
                inputTokens,
                inputCost,
                model,
              });
              setContextWindow(nextContextWindow);
            },
            onDelta: (text) => {
              setMessages((current) =>
                current.map((message) =>
                  message.id === assistantId
                    ? { ...message, content: message.content + text }
                    : message,
                ),
              );
            },
            onRestart: (model, notice) => {
              setPendingUsage((current) =>
                current ? { ...current, model } : current,
              );
              setMessages((current) =>
                current.map((message) =>
                  message.id === assistantId
                    ? {
                        ...message,
                        content: `${notice}\n\n`,
                        streaming: true,
                        model,
                      }
                    : message,
                ),
              );
            },
            onError: (message) => {
              setPendingUsage(null);
              setMessages((current) =>
                current.map((entry) =>
                  entry.id === assistantId
                    ? {
                        ...entry,
                        content: message,
                        streaming: false,
                      }
                    : entry,
                ),
              );
            },
            onComplete: (metadata) => {
              setPendingUsage(null);
              setContextWindow(metadata.contextWindow);
              setSessionUsage((current) =>
                buildSessionUsage([
                  ...current.messages,
                  {
                    inputTokens: metadata.inputTokens,
                    outputTokens: metadata.outputTokens,
                    cost: metadata.cost,
                    model: metadata.model,
                    latencyMs: metadata.latencyMs,
                    sourceChunks: metadata.sourceChunks,
                  },
                ]),
              );
              setMessages((current) =>
                current.map((message) =>
                  message.id === assistantId
                    ? {
                        ...message,
                        streaming: false,
                        model: metadata.model,
                        sourceChunks: metadata.sourceChunks,
                      }
                    : message,
                ),
              );
            },
          },
        );
      } catch (error) {
        setPendingUsage(null);
        const message =
          error instanceof Error ? error.message : "The chat request failed.";
        setMessages((current) =>
          current.map((entry) =>
            entry.id === assistantId
              ? { ...entry, content: message, streaming: false }
              : entry,
          ),
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [isStreaming, messages],
  );

  const resetConversation = useCallback(() => {
    if (isStreaming) {
      return;
    }
    setMessages([]);
    setSessionUsage(emptySessionUsage);
    setPendingUsage(null);
    setContextWindow(null);
  }, [isStreaming]);

  return {
    messages,
    isStreaming,
    sessionUsage,
    pendingUsage,
    contextWindow,
    sendMessage,
    resetConversation,
  };
}
