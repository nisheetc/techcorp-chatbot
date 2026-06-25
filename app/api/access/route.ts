import "server-only";

import { getAppAccessToken } from "@/lib/rate-limit/config";

export async function POST(request: Request): Promise<Response> {
  const configuredToken = getAppAccessToken();
  if (!configuredToken) {
    return Response.json(
      { error: "Access protection is not enabled on this deployment." },
      { status: 404 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const token =
    body &&
    typeof body === "object" &&
    "token" in body &&
    typeof (body as { token: unknown }).token === "string"
      ? (body as { token: string }).token.trim()
      : "";

  if (!token || token !== configuredToken) {
    return Response.json({ error: "Invalid access token." }, { status: 401 });
  }

  const secure =
    process.env.NODE_ENV === "production" ? "; Secure" : "";

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `tc_access=1; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800${secure}`,
    },
  });
}
