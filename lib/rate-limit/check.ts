import "server-only";

import { createServiceClient } from "@/lib/supabase/service-client";

import { checkMemoryRateLimit } from "./memory-store";
import type { RateLimitPolicy, RateLimitScope } from "./config";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

function retryAfterSecondsFromReset(resetAt: Date | number): number {
  const resetAtMs = resetAt instanceof Date ? resetAt.getTime() : resetAt;
  return Math.max(1, Math.ceil((resetAtMs - Date.now()) / 1000));
}

async function checkSupabaseRateLimit(
  bucket: string,
  policy: RateLimitPolicy,
): Promise<RateLimitResult | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("check_and_increment_rate_limit", {
    p_bucket: bucket,
    p_max: policy.max,
    p_window_seconds: policy.windowSeconds,
  });

  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  const row = data[0] as {
    allowed: boolean;
    remaining: number;
    reset_at: string;
  };

  const resetAt = new Date(row.reset_at);
  return {
    allowed: row.allowed,
    remaining: row.remaining,
    retryAfterSeconds: retryAfterSecondsFromReset(resetAt),
  };
}

export async function consumeRateLimit(
  scope: RateLimitScope,
  bucketSuffix: string,
  policy: RateLimitPolicy,
): Promise<RateLimitResult> {
  if (policy.max === 0) {
    return { allowed: true, remaining: Number.MAX_SAFE_INTEGER, retryAfterSeconds: 0 };
  }

  const bucket = `${scope}:${bucketSuffix}`;

  try {
    const supabaseResult = await checkSupabaseRateLimit(bucket, policy);
    if (supabaseResult) {
      return supabaseResult;
    }
  } catch {
    // Fall through to in-memory limiter when Supabase is unavailable.
  }

  const memoryResult = checkMemoryRateLimit(
    bucket,
    policy.max,
    policy.windowSeconds,
  );

  return {
    allowed: memoryResult.allowed,
    remaining: memoryResult.remaining,
    retryAfterSeconds: retryAfterSecondsFromReset(memoryResult.resetAtMs),
  };
}

export function rateLimitErrorMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / 60);
  if (minutes <= 1) {
    return "Rate limit reached. Please wait a minute and try again.";
  }
  return `Rate limit reached. Please try again in about ${minutes} minutes.`;
}
