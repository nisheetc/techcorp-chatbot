import { google } from "@ai-sdk/google";

import { env } from "@/lib/env";
import { createProviderAdapter } from "@/lib/providers/create-adapter";

export const googleAdapter = createProviderAdapter({
  id: "google",
  hasApiKey: () => Boolean(env.providers.googleGenerativeAiApiKey()),
  resolveModel: (modelId) => google(modelId),
});
