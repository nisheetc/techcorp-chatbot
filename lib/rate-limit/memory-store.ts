type MemoryBucket = {
  count: number;
  resetAtMs: number;
};

const store = new Map<string, MemoryBucket>();

export type MemoryRateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
};

export function checkMemoryRateLimit(
  bucket: string,
  max: number,
  windowSeconds: number,
  nowMs = Date.now(),
): MemoryRateLimitResult {
  const windowMs = windowSeconds * 1000;
  const existing = store.get(bucket);

  if (!existing || existing.resetAtMs <= nowMs) {
    const resetAtMs = nowMs + windowMs;
    store.set(bucket, { count: 1, resetAtMs });
    return { allowed: true, remaining: Math.max(0, max - 1), resetAtMs };
  }

  existing.count += 1;
  store.set(bucket, existing);

  return {
    allowed: existing.count <= max,
    remaining: Math.max(0, max - existing.count),
    resetAtMs: existing.resetAtMs,
  };
}

/** Test helper — clears the in-process fallback store. */
export function resetMemoryRateLimitStore(): void {
  store.clear();
}
