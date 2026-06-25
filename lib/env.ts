function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required server environment variable: ${name}`);
  }
  return value;
}

function optional(name: string): string | undefined {
  return process.env[name] || undefined;
}

function supabaseUrl(): string {
  return (
    process.env.SUPABASE_URL ??
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    required("SUPABASE_URL")
  );
}

/** Server-only env access. Import only from route handlers, server components, or scripts — never from client components. */
export const env = {
  supabase: {
    url: supabaseUrl,
    serviceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY"),
  },
  providers: {
    anthropicApiKey: () => optional("ANTHROPIC_API_KEY"),
    openaiApiKey: () => optional("OPENAI_API_KEY"),
    googleGenerativeAiApiKey: () => optional("GOOGLE_GENERATIVE_AI_API_KEY"),
  },
} as const;

export type ServerEnv = typeof env;
