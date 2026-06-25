import { NextRequest, NextResponse } from "next/server";

function hasAccessCookie(request: NextRequest): boolean {
  return request.cookies.get("tc_access")?.value === "1";
}

function hasAccessHeader(request: NextRequest, token: string): boolean {
  return request.headers.get("authorization") === `Bearer ${token}`;
}

function isPublicAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  );
}

export function middleware(request: NextRequest) {
  const accessToken = process.env.APP_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (pathname === "/access" || pathname.startsWith("/api/access")) {
    return NextResponse.next();
  }

  if (isPublicAsset(pathname)) {
    return NextResponse.next();
  }

  const authorized =
    hasAccessCookie(request) || hasAccessHeader(request, accessToken);

  if (authorized) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      {
        error: "Access denied. An access token is required.",
        code: "unauthorized",
      },
      { status: 401 },
    );
  }

  const accessUrl = request.nextUrl.clone();
  accessUrl.pathname = "/access";
  accessUrl.search = "";
  return NextResponse.redirect(accessUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
