import "server-only";

import { getModelById } from "@/lib/models/config";
import { enforceApiGuards } from "@/lib/rate-limit/enforce";
import { validateChatRequestLimits } from "@/lib/rate-limit/request-limits";
import type { ChatRequestBody } from "@/lib/providers/types";
import { measureContextWindowForMessages } from "@/lib/usage/context-window";

function isContextWindowRequest(
  value: unknown,
): value is Pick<ChatRequestBody, "model" | "messages"> {
  if (!value || typeof value !== "object") {
    return false;
  }

  const body = value as Pick<ChatRequestBody, "model" | "messages">;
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
  const guardResponse = await enforceApiGuards(request, "usage");
  if (guardResponse) {
    return guardResponse;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isContextWindowRequest(body)) {
    return Response.json(
      { error: "Invalid request body: model and messages are required" },
      { status: 400 },
    );
  }

  if (body.messages.length === 0) {
    return Response.json({ usedTokens: 0, contextWindow: 0, percent: 0, level: "ok" });
  }

  const requestLimitError = validateChatRequestLimits(body.messages);
  if (requestLimitError) {
    return Response.json({ error: requestLimitError }, { status: 400 });
  }

  if (!getModelById(body.model)) {
    return Response.json({ error: `Unknown model: ${body.model}` }, { status: 400 });
  }

  const lastMessage = body.messages[body.messages.length - 1];
  if (lastMessage.role !== "user") {
    return Response.json(
      { error: "The last message must be from the user" },
      { status: 400 },
    );
  }

  try {
    const usage = await measureContextWindowForMessages(body.model, body.messages);
    return Response.json(usage);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to measure context window usage",
      },
      { status: 500 },
    );
  }
}
