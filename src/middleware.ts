import { NextRequest, NextResponse } from "next/server";

// Allow self-signed certificates in development
// Forced for debugging - if this works, we need to set it in env
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
console.log("[Middleware] SSL Validation Disabled (NODE_TLS_REJECT_UNAUTHORIZED=0)");

function normalizeApiOrigin(value: string | undefined): string {
  const raw = (value ?? "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  return raw.endsWith("/api") ? raw.slice(0, -4) : raw;
}

function getApiOrigin(req: NextRequest): string {
  const fromEnv =
    normalizeApiOrigin(process.env.NEXT_PUBLIC_API_URL) ||
    normalizeApiOrigin(process.env.NEXT_PUBLIC_RPLUS_API_URL);

  if (fromEnv) return fromEnv;

  // Fallback to the request's origin (useful in development)
  const origin = req.nextUrl.origin;
  if (origin) return origin;

  const host = req.nextUrl.hostname.toLowerCase();
  if (host.endsWith("rubikom.kz")) return "https://api.rubikom.kz";
  return "";
}

function isPublicPath(pathname: string): boolean {
  if (pathname === "/login") return true;
  if (pathname.startsWith("/api/")) return true;
  if (pathname.startsWith("/_next/")) return true;
  if (pathname.startsWith("/favicon")) return true;
  if (pathname.startsWith("/assets/")) return true;
  if (pathname.startsWith("/public/")) return true;
  return false;
}

function splitSetCookie(headerValue: string): string[] {
  if (!headerValue) return [];
  // Split on commas that start a new cookie (<name>=...), not on Expires=... commas.
  return headerValue.split(/,(?=\s*[^;=\s]+=[^;]*)/g).map((x) => x.trim()).filter(Boolean);
}

async function tryRefresh(req: NextRequest): Promise<string[] | null> {
  const apiOrigin = getApiOrigin(req);
  if (!apiOrigin) return null;

  const cookie = req.headers.get("cookie");
  if (!cookie) return null;

  try {
    const res = await fetch(`${apiOrigin}/api/auth/refresh`, {
      method: "POST",
      headers: {
        cookie,
        "X-Auth-Mode": "cookie",
      },
      redirect: "manual",
      cache: "no-store",
    });

    if (!res.ok) return null;

    const raw = res.headers.get("set-cookie");
    if (!raw) return [];
    return splitSetCookie(raw);
  } catch (error) {
    // API is not available (e.g., in dev mode without backend)
    console.error('Auth refresh failed:', {
      url: `${apiOrigin}/api/auth/refresh`,
      message: error instanceof Error ? error.message : 'Unknown error',
      cause: error instanceof Error ? (error.cause as any) : undefined,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublicPath(pathname)) return NextResponse.next();

  const accessToken =
    req.cookies.get("accessToken")?.value ||
    req.cookies.get("access_token")?.value ||
    "";

  if (accessToken) return NextResponse.next();

  const refreshToken =
    req.cookies.get("refreshToken")?.value ||
    req.cookies.get("refresh_token")?.value ||
    "";

  if (!refreshToken) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const refreshedCookies = await tryRefresh(req);
  if (
    refreshedCookies === null ||
    refreshedCookies.length === 0 ||
    !refreshedCookies.some((c) => /^access(Token|_token)=/i.test(c.trim()))
  ) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Middleware runs before Server Components. Cookies set on the middleware response
  // are NOT visible to the current request in `cookies()` inside layouts/pages.
  // Redirect once so the next request carries fresh cookies.
  const res =
    req.method === "GET" || req.method === "HEAD"
      ? NextResponse.redirect(req.nextUrl)
      : NextResponse.next();

  for (const cookie of refreshedCookies) res.headers.append("set-cookie", cookie);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
