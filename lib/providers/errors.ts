import {
  APICallError,
  LoadAPIKeyError,
  NoSuchModelError,
} from "ai";

import type { NormalizedErrorCode } from "@/lib/providers/types";

const CONTEXT_OVERFLOW_PATTERNS = [
  /context length/i,
  /context window/i,
  /maximum context/i,
  /too many tokens/i,
  /prompt is too long/i,
  /token limit/i,
];

export function mapProviderError(error: unknown): NormalizedErrorCode {
  if (error instanceof LoadAPIKeyError) {
    return "auth_error";
  }

  if (error instanceof NoSuchModelError) {
    return "unavailable";
  }

  if (error instanceof APICallError) {
    const status = error.statusCode ?? 0;
    const message = error.message ?? "";

    if (status === 401 || status === 403) {
      return "auth_error";
    }
    if (status === 429) {
      return "rate_limited";
    }
    if (status === 502 || status === 503 || status === 504) {
      return "unavailable";
    }
    if (
      status === 400 &&
      CONTEXT_OVERFLOW_PATTERNS.some((pattern) => pattern.test(message))
    ) {
      return "context_overflow";
    }
    if (CONTEXT_OVERFLOW_PATTERNS.some((pattern) => pattern.test(message))) {
      return "context_overflow";
    }
  }

  if (error instanceof Error) {
    if (CONTEXT_OVERFLOW_PATTERNS.some((pattern) => pattern.test(error.message))) {
      return "context_overflow";
    }
  }

  return "unavailable";
}

export function publicErrorMessage(code: NormalizedErrorCode): string {
  switch (code) {
    case "rate_limited":
      return "The model provider is rate limiting requests. Please wait and try again.";
    case "auth_error":
      return "The chat service is not configured correctly. Contact an administrator.";
    case "context_overflow":
      return "The conversation is too long for the selected model. Start a new conversation or switch models.";
    case "unavailable":
    default:
      return "The model provider is temporarily unavailable. Please try again.";
  }
}
