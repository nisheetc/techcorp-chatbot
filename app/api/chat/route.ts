import "server-only";

import { KNOWLEDGE_BASE_ID } from "@/lib/kb/config";
import { getModelById } from "@/lib/models/config";
import { enforceApiGuards } from "@/lib/rate-limit/enforce";
import { validateChatRequestLimits } from "@/lib/rate-limit/request-limits";
import { streamWithFallback } from "@/lib/providers/index";
import type {
  ChatMetadataEvent,
  ChatRequestBody,
  ChatStreamEvent,
} from "@/lib/providers/types";
import { assembleSystemPrompt } from "@/lib/rag/prompt";
import { retrieveContext } from "@/lib/rag/retrieve";
import { calculateInputCost, calculateMessageCost } from "@/lib/usage/cost";
import {
  computeContextWindowUsage,
  countAssembledPromptTokens,
} from "@/lib/usage/context-window";
import type { SourceChunk } from "@/lib/usage/types";

function encodeSse(event: ChatStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

function isChatRequestBody(value: unknown): value is ChatRequestBody {
  if (!value || typeof value !== "object") {
    return false;
  }

  const body = value as ChatRequestBody;
  return (
    typeof body.model === "string" &&
    Array.isArray(body.messages) &&
    body.messages.every(
      (message) =>
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string",
    )
  );
}

export async function POST(request: Request): Promise<Response> {
  const guardResponse = await enforceApiGuards(request, "chat");
  if (guardResponse) {
    return guardResponse;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isChatRequestBody(body)) {
    return Response.json(
      { error: "Invalid request body: model and messages are required" },
      { status: 400 },
    );
  }

  if (body.messages.length === 0) {
    return Response.json({ error: "messages must not be empty" }, { status: 400 });
  }

  const requestLimitError = validateChatRequestLimits(body.messages);
  if (requestLimitError) {
    return Response.json({ error: requestLimitError }, { status: 400 });
  }

  const lastMessage = body.messages[body.messages.length - 1];
  if (lastMessage.role !== "user") {
    return Response.json(
      { error: "The last message must be from the user" },
      { status: 400 },
    );
  }

  if (!getModelById(body.model)) {
    return Response.json({ error: `Unknown model: ${body.model}` }, { status: 400 });
  }

  if (body.knowledgeBaseId && body.knowledgeBaseId !== KNOWLEDGE_BASE_ID) {
    return Response.json({ error: "Unknown knowledge base id" }, { status: 400 });
  }

  const requestedModel = getModelById(body.model)!;

  const question = lastMessage.content;
  const history = body.messages.slice(0, -1);

  const retrieval = await retrieveContext({ question, history });
  const systemPrompt =
    body.systemPrompt ?? assembleSystemPrompt(retrieval.contextText);

  const contextTokens = countAssembledPromptTokens(
    body.model,
    systemPrompt,
    body.messages,
  );
  const contextUsage = computeContextWindowUsage(
    contextTokens,
    requestedModel.contextWindow,
  );
  const inputCost = calculateInputCost(body.model, contextTokens);

  const sourceChunks: SourceChunk[] = retrieval.chunks.map((chunk) => ({
    id: chunk.id,
    product: chunk.product,
    section: chunk.section,
    score: chunk.score,
  }));

  const simulateMidStreamFailure =
    process.env.NODE_ENV === "development" &&
    request.headers.get("x-simulate-mid-stream-failure") === "1";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const startedAt = Date.now();
      let actualModelId = body.model;
      let restarted = false;
      let fallbackFrom: string | undefined;
      let inputTokens = 0;
      let outputTokens = 0;

      const push = (event: ChatStreamEvent) => {
        controller.enqueue(encoder.encode(encodeSse(event)));
      };

      try {
        push({
          type: "input_usage",
          inputTokens: contextTokens,
          inputCost,
          contextTokens: contextUsage.usedTokens,
          contextWindow: contextUsage.contextWindow,
        });

        for await (const event of streamWithFallback(
          {
            modelId: body.model,
            systemPrompt,
            messages: body.messages,
          },
          { simulateMidStreamFailure },
        )) {
          if (event.type === "restart") {
            restarted = true;
            actualModelId = event.model;
            push(event);
            continue;
          }

          if (event.type === "active_model") {
            actualModelId = event.modelId;
            if (actualModelId !== body.model) {
              fallbackFrom = body.model;
            }
            continue;
          }

          if (event.type === "usage") {
            inputTokens = event.inputTokens;
            outputTokens = event.outputTokens;
            push(event);
            continue;
          }

          if (event.type === "done") {
            if (actualModelId !== body.model && !restarted) {
              fallbackFrom = body.model;
            }

            const metadata: ChatMetadataEvent = {
              type: "metadata",
              inputTokens,
              outputTokens,
              cost: calculateMessageCost(
                actualModelId,
                inputTokens,
                outputTokens,
              ),
              model: actualModelId,
              latencyMs: Date.now() - startedAt,
              sourceChunks,
              contextTokens: inputTokens,
              contextWindow: getModelById(actualModelId)?.contextWindow ?? contextUsage.contextWindow,
              ...(fallbackFrom ? { fallbackFrom } : {}),
              ...(restarted ? { restarted: true } : {}),
            };
            push(metadata);
            continue;
          }

          if (event.type === "error") {
            push({
              ...event,
              message: event.message ?? "Request failed",
            });
            continue;
          }

          push(event);
        }
      } catch (error) {
        push({
          type: "error",
          code: "unavailable",
          message:
            error instanceof Error
              ? error.message
              : "Unexpected error while streaming",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
