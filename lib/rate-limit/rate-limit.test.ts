import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  checkMemoryRateLimit,
  resetMemoryRateLimitStore,
} from "@/lib/rate-limit/memory-store";
import { validateChatRequestLimits } from "@/lib/rate-limit/request-limits";

describe("checkMemoryRateLimit", () => {
  it("allows requests until the limit is reached", () => {
    resetMemoryRateLimitStore();
    const now = 1_700_000_000_000;

    assert.deepEqual(checkMemoryRateLimit("chat:test", 2, 60, now), {
      allowed: true,
      remaining: 1,
      resetAtMs: now + 60_000,
    });
    assert.deepEqual(checkMemoryRateLimit("chat:test", 2, 60, now + 1), {
      allowed: true,
      remaining: 0,
      resetAtMs: now + 60_000,
    });
    assert.deepEqual(checkMemoryRateLimit("chat:test", 2, 60, now + 2), {
      allowed: false,
      remaining: 0,
      resetAtMs: now + 60_000,
    });
  });

  it("resets the bucket after the window expires", () => {
    resetMemoryRateLimitStore();
    const now = 1_700_000_000_000;

    checkMemoryRateLimit("chat:reset", 1, 30, now);
    const afterWindow = checkMemoryRateLimit("chat:reset", 1, 30, now + 31_000);

    assert.equal(afterWindow.allowed, true);
    assert.equal(afterWindow.remaining, 0);
  });
});

describe("validateChatRequestLimits", () => {
  it("rejects conversations that exceed the history cap", () => {
    const messages = Array.from({ length: 41 }, (_, index) => ({
      role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: "hello",
    }));

    assert.match(
      validateChatRequestLimits(messages) ?? "",
      /too long/i,
    );
  });

  it("rejects oversized messages", () => {
    assert.match(
      validateChatRequestLimits([
        { role: "user", content: "x".repeat(8_001) },
      ]) ?? "",
      /characters or fewer/i,
    );
  });
});
