import { anthropic } from "@ai-sdk/anthropic";

import { env } from "@/lib/env";
import { createProviderAdapter } from "@/lib/providers/create-adapter";

export const anthropicAdapter = createProviderAdapter({
  id: "anthropic",
  hasApiKey: () => Boolean(env.providers.anthropicApiKey()),
  resolveModel: (modelId) => anthropic(modelId),
});
