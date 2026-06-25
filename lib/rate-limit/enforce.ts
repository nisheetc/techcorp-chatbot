import "server-only";

import { isAccessGranted, unauthorizedResponse } from "./access";
import {
  consumeRateLimit,
  rateLimitErrorMessage,
  type RateLimitResult,
} from "./check";
import { getRateLimitPolicy, type RateLimitScope } from "./config";
import { getClientIp } from "./client-ip";

function rateLimitedResponse(result: RateLimitResult): Response {
  return Response.json(
    {
      error: rateLimitErrorMessage(result.retryAfterSeconds),
      code: "rate_limited",
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Remaining": String(result.remaining),
      },
    },
  );
}

export async function enforceApiGuards(
  request: Request,
  scope: RateLimitScope,
): Promise<Response | null> {
  if (!isAccessGranted(request)) {
    return unauthorizedResponse();
  }

  const policy = getRateLimitPolicy(scope);
  if (policy.max === 0) {
    return null;
  }

  const result = await consumeRateLimit(scope, getClientIp(request), policy);
  if (!result.allowed) {
    return rateLimitedResponse(result);
  }

  return null;
}
