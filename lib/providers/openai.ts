import { openai } from "@ai-sdk/openai";

import { env } from "@/lib/env";
import { createProviderAdapter } from "@/lib/providers/create-adapter";

export const openaiAdapter = createProviderAdapter({
  id: "openai",
  hasApiKey: () => Boolean(env.providers.openaiApiKey()),
  resolveModel: (modelId) => openai(modelId),
  streamOptions: () => ({
    openai: {
      streamOptions: {
        includeUsage: true,
      },
    },
  }),
});
