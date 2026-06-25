import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  computeContextWindowUsage,
  getContextWarningLevel,
} from "@/lib/usage/context-window";

describe("getContextWarningLevel", () => {
  it("returns ok below 75%", () => {
    assert.equal(getContextWarningLevel(74.9), "ok");
  });

  it("returns amber at 75% and below 90%", () => {
    assert.equal(getContextWarningLevel(75), "amber");
    assert.equal(getContextWarningLevel(89.9), "amber");
  });

  it("returns red at 90% and above", () => {
    assert.equal(getContextWarningLevel(90), "red");
    assert.equal(getContextWarningLevel(100), "red");
  });
});

describe("computeContextWindowUsage", () => {
  it("computes percent and level together", () => {
    const usage = computeContextWindowUsage(900, 1_000);
    assert.equal(usage.percent, 90);
    assert.equal(usage.level, "red");
  });
});
