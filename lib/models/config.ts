import modelsConfig from "@/config/models.json";

export interface ModelPricingTier {
  maxInputTokens: number | null;
  input: number;
  output: number;
}

export interface ModelDefinition {
  id: string;
  provider: string;
  providerLabel: string;
  displayName: string;
  description: string;
  default: boolean;
  contextWindow: number;
  maxOutputTokens: number;
  pricing: ModelPricingTier[];
}

export interface ModelsRegistry {
  providerFallbackOrder: string[];
  models: ModelDefinition[];
}

export function getModelsRegistry(): ModelsRegistry {
  return {
    providerFallbackOrder: modelsConfig.providerFallbackOrder as string[],
    models: modelsConfig.models as ModelDefinition[],
  };
}

export function getModels(): ModelDefinition[] {
  return getModelsRegistry().models;
}

export function getProviderFallbackOrder(): string[] {
  return getModelsRegistry().providerFallbackOrder;
}

export function getModelById(modelId: string): ModelDefinition | undefined {
  return getModels().find((model) => model.id === modelId);
}

export function getDefaultModelForProvider(
  providerId: string,
): ModelDefinition | undefined {
  const models = getModels().filter((model) => model.provider === providerId);
  return models.find((model) => model.default) ?? models[0];
}

export function getDefaultModelId(): string {
  const preferred = getModels().find((model) => model.default);
  return preferred?.id ?? getModels()[0]?.id ?? "";
}

export function getModelsByProvider(providerId: string): ModelDefinition[] {
  return getModels().filter((model) => model.provider === providerId);
}
