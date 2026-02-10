import { NextRequest, NextResponse } from "next/server";

// Allow self-signed certificates in development only
if (process.env.NODE_ENV !== "production") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

function normalizeApiOrigin(value: string | undefined): string {
  const raw = (value ?? "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  return raw.endsWith("/api") ? raw.slice(0, -4) : raw;
}

function getApiOrigin(req: NextRequest): string {
  // Middleware runs server-side only — prefer internal URL (direct to gateway inside k8s)
  const fromEnv =
    normalizeApiOrigin(process.env.API_URL) ||
    normalizeApiOrigin(process.env.RPLUS_API_URL) ||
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

function isMobileUserAgent(value: string | null): boolean {
  if (!value) return false;
  return /(android|iphone|ipad|ipod|mobile|windows phone|mobi)/i.test(value);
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



// Add imports for i18n (inline consts to avoid import issues in edge runtime if config imports node stuff)
const DEFAULT_LANG = 'ru';
const SUPPORTED_LANGS = ['ru', 'en'];
const LANG_COOKIE = 'NEXT_LOCALE';

function getLocale(req: NextRequest): string {
  // 1. Check cookie
  const cookie = req.cookies.get(LANG_COOKIE)?.value;
  if (cookie && SUPPORTED_LANGS.includes(cookie)) return cookie;

  // 2. Check header
  const acceptLang = req.headers.get("accept-language");
  // Simple check: if starts with 'en', use en.
  if (acceptLang?.startsWith("en")) return "en";

  return DEFAULT_LANG;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isRoot = pathname === "/";
  const isMobile = isMobileUserAgent(req.headers.get("user-agent"));
  const isMobilePath = pathname === "/mobile";
  const targetPath = isRoot ? (isMobile ? "/mobile" : "/dashboard") : pathname;
  const targetUrl = req.nextUrl.clone();
  targetUrl.pathname = targetPath;

  // Skip public assets/api/next internals
  if (!isPublicPath(pathname)) {
    // Auth Checks Logic (Preserve existing)
    const accessToken =
      req.cookies.get("accessToken")?.value ||
      req.cookies.get("access_token")?.value ||
      "";

    if (!accessToken) {
      const refreshToken =
        req.cookies.get("refreshToken")?.value ||
        req.cookies.get("refresh_token")?.value ||
        "";

      if (!refreshToken) {
        const url = req.nextUrl.clone();
        url.pathname = "/login";
        url.searchParams.set("next", targetPath);
        return NextResponse.redirect(url);
      }

      // Try refresh logic (Preserve existing)
      const refreshedCookies = await tryRefresh(req);
      if (
        refreshedCookies === null ||
        refreshedCookies.length === 0 ||
        !refreshedCookies.some((c) => /^access(Token|_token)=/i.test(c.trim()))
      ) {
        const url = req.nextUrl.clone();
        url.pathname = "/login";
        url.searchParams.set("next", targetPath);
        return NextResponse.redirect(url);
      }

      // Refresh handling redirect (Preserve existing)
      const res =
        req.method === "GET" || req.method === "HEAD"
          ? NextResponse.redirect(targetUrl)
          : NextResponse.next();

      for (const cookie of refreshedCookies) res.headers.append("set-cookie", cookie);

      // ADD I18N COOKIE IF MISSING
      if (!req.cookies.has(LANG_COOKIE)) {
        const locale = getLocale(req);
        res.cookies.set(LANG_COOKIE, locale);
      }

      return res;
    }
  }

  if (isMobile && !isMobilePath && !isPublicPath(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/mobile";
    url.searchParams.set("next", pathname);
    const res = NextResponse.redirect(url);
    if (!req.cookies.has(LANG_COOKIE)) {
      const locale = getLocale(req);
      res.cookies.set(LANG_COOKIE, locale);
    }
    return res;
  }

  if (!isMobile && isMobilePath) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    const res = NextResponse.redirect(url);
    if (!req.cookies.has(LANG_COOKIE)) {
      const locale = getLocale(req);
      res.cookies.set(LANG_COOKIE, locale);
    }
    return res;
  }

  if (isRoot) {
    const res = NextResponse.redirect(targetUrl);
    if (!req.cookies.has(LANG_COOKIE)) {
      const locale = getLocale(req);
      res.cookies.set(LANG_COOKIE, locale);
    }
    return res;
  }

  // For valid session or public path, ensure locale cookie exists
  const res = NextResponse.next();
  if (!req.cookies.has(LANG_COOKIE)) {
    const locale = getLocale(req);
    res.cookies.set(LANG_COOKIE, locale);
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
