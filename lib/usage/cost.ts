import { getModelById } from "@/lib/models/config";
import type { ModelPricingTier } from "@/lib/models/config";
import { roundCost } from "@/lib/usage/session";

export function selectPricingTier(
  pricing: ModelPricingTier[],
  inputTokens: number,
): ModelPricingTier {
  for (const tier of pricing) {
    if (tier.maxInputTokens === null || inputTokens <= tier.maxInputTokens) {
      return tier;
    }
  }
  return pricing[pricing.length - 1];
}

function resolveModelPricing(modelId: string, inputTokens: number) {
  const model = getModelById(modelId);
  if (!model) {
    throw new Error(`Unknown model id: ${modelId}`);
  }
  return selectPricingTier(model.pricing, inputTokens);
}

/** Input-side cost only (known before generation completes). */
export function calculateInputCost(
  modelId: string,
  inputTokens: number,
): number {
  const tier = resolveModelPricing(modelId, inputTokens);
  return roundCost((inputTokens / 1_000_000) * tier.input);
}

/** Tier-aware total message cost from config/models.json (USD). */
export function calculateMessageCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const tier = resolveModelPricing(modelId, inputTokens);
  const inputCost = (inputTokens / 1_000_000) * tier.input;
  const outputCost = (outputTokens / 1_000_000) * tier.output;
  return roundCost(inputCost + outputCost);
}
