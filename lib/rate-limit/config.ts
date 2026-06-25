export type RateLimitScope = "chat" | "usage";

export type RateLimitPolicy = {
  max: number;
  windowSeconds: number;
};

function parsePositiveInt(
  value: string | undefined,
  fallback: number,
): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }

  return parsed;
}

export function getRateLimitPolicy(scope: RateLimitScope): RateLimitPolicy {
  if (scope === "chat") {
    return {
      max: parsePositiveInt(process.env.RATE_LIMIT_CHAT_MAX, 30),
      windowSeconds: parsePositiveInt(
        process.env.RATE_LIMIT_CHAT_WINDOW_SECONDS,
        3600,
      ),
    };
  }

  return {
    max: parsePositiveInt(process.env.RATE_LIMIT_USAGE_MAX, 120),
    windowSeconds: parsePositiveInt(
      process.env.RATE_LIMIT_USAGE_WINDOW_SECONDS,
      3600,
    ),
  };
}

export function getRequestLimits() {
  return {
    maxMessageChars: parsePositiveInt(
      process.env.MAX_CHAT_MESSAGE_CHARS,
      8_000,
    ),
    maxHistoryMessages: parsePositiveInt(
      process.env.MAX_CHAT_HISTORY_MESSAGES,
      40,
    ),
  };
}

export function getAppAccessToken(): string | undefined {
  const token = process.env.APP_ACCESS_TOKEN?.trim();
  return token || undefined;
}
