import "server-only";

import { getAppAccessToken } from "./config";

export function isAccessGranted(request: Request): boolean {
  const configuredToken = getAppAccessToken();
  if (!configuredToken) {
    return true;
  }

  const authorization = request.headers.get("authorization");
  if (authorization === `Bearer ${configuredToken}`) {
    return true;
  }

  const cookieHeader = request.headers.get("cookie") ?? "";
  return cookieHeader.split(";").some((part) => part.trim() === "tc_access=1");
}

export function unauthorizedResponse(): Response {
  return Response.json(
    {
      error: "Access denied. An access token is required.",
      code: "unauthorized",
    },
    { status: 401 },
  );
}
