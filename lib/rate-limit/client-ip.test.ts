import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getClientIp } from "@/lib/rate-limit/client-ip";

describe("getClientIp", () => {
  it("uses the first address in x-forwarded-for", () => {
    const request = new Request("https://example.com/api/chat", {
      headers: {
        "x-forwarded-for": "203.0.113.10, 10.0.0.1",
      },
    });

    assert.equal(getClientIp(request), "203.0.113.10");
  });

  it("falls back to x-real-ip", () => {
    const request = new Request("https://example.com/api/chat", {
      headers: {
        "x-real-ip": "198.51.100.4",
      },
    });

    assert.equal(getClientIp(request), "198.51.100.4");
  });

  it("returns unknown when no proxy headers are present", () => {
    const request = new Request("https://example.com/api/chat");
    assert.equal(getClientIp(request), "unknown");
  });
});
