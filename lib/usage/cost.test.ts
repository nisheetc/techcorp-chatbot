import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  calculateInputCost,
  calculateMessageCost,
  selectPricingTier,
} from "@/lib/usage/cost";

describe("selectPricingTier", () => {
  it("selects the flat tier for models without bands", () => {
    const tier = selectPricingTier(
      [{ maxInputTokens: null, input: 3, output: 15 }],
      500_000,
    );
    assert.equal(tier.input, 3);
    assert.equal(tier.output, 15);
  });

  it("selects the lower band at or below the Gemini 3.1 Pro threshold", () => {
    const pricing = [
      { maxInputTokens: 200_000, input: 2, output: 12 },
      { maxInputTokens: null, input: 4, output: 18 },
    ];

    assert.deepEqual(selectPricingTier(pricing, 200_000), pricing[0]);
    assert.deepEqual(selectPricingTier(pricing, 150_000), pricing[0]);
  });

  it("selects the higher band above 200K input tokens", () => {
    const pricing = [
      { maxInputTokens: 200_000, input: 2, output: 12 },
      { maxInputTokens: null, input: 4, output: 18 },
    ];

    assert.deepEqual(selectPricingTier(pricing, 200_001), pricing[1]);
    assert.deepEqual(selectPricingTier(pricing, 350_000), pricing[1]);
  });
});

describe("calculateMessageCost", () => {
  it("computes flat-rate Claude Sonnet cost", () => {
    const cost = calculateMessageCost("claude-sonnet-4-6", 1_000, 500);
    assert.equal(cost, 0.0105);
  });

  it("computes Gemini 3.1 Pro cost in the <=200K band", () => {
    const cost = calculateMessageCost("gemini-3.1-pro", 100_000, 500);
    assert.equal(cost, 0.206);
  });

  it("computes Gemini 3.1 Pro cost in the >200K band", () => {
    const cost = calculateMessageCost("gemini-3.1-pro", 250_000, 500);
    assert.equal(cost, 1.009);
  });

  it("throws for an unknown model id", () => {
    assert.throws(
      () => calculateMessageCost("not-a-real-model", 100, 50),
      /Unknown model id: not-a-real-model/,
    );
  });
});

describe("calculateInputCost", () => {
  it("computes input-side cost only", () => {
    const cost = calculateInputCost("gpt-5.4-mini", 2_000_000);
    assert.equal(cost, 1.5);
  });

  it("uses the higher input band when input tokens exceed the tier threshold", () => {
    const cost = calculateInputCost("gemini-3.1-pro", 250_000);
    assert.equal(cost, 1);
  });
});
