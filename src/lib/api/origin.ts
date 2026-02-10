// Server-side: prefer internal URL (no Traefik roundtrip inside k8s)
// Client-side: always use public NEXT_PUBLIC_* (baked into JS bundle)
const isServer = typeof window === "undefined";

const API_BASE = isServer
  ? (process.env.API_URL ||
    process.env.RPLUS_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_RPLUS_API_URL ||
    "")
  : (process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_RPLUS_API_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "");

function normalizeApiOrigin(value: string): string {
  const trimmed = value.replace(/\/+$/, "");
  return trimmed.endsWith("/api") ? trimmed.slice(0, -4) : trimmed;
}

export const API_ORIGIN = normalizeApiOrigin(API_BASE);

// Best-effort fallback for local domain setups when env vars are not wired (client-only).
// Keeps SSR safe by only using window when available.
export function getApiOriginFallback(): string {
  if (API_ORIGIN) return API_ORIGIN;
  if (typeof window === "undefined") return "";

  const host = window.location.hostname.toLowerCase();
  if (host.endsWith("rubikom.kz")) return "https://api.rubikom.kz";
  if (host === "localhost" || host === "127.0.0.1") return "";
  return "";
}

// Resolve API origin for client usage, avoiding internal docker hostnames in browser context.
export function resolveApiOrigin(): string {
  if (typeof window === "undefined") return API_ORIGIN;
  const fallback = getApiOriginFallback();
  if (!API_ORIGIN) return fallback;

  const currentHost = window.location.hostname.toLowerCase();
  try {
    const apiHost = new URL(API_ORIGIN, window.location.origin).hostname.toLowerCase();
    if (apiHost.includes("rplus-kernel")) return fallback;
    if ((apiHost === "localhost" || apiHost === "127.0.0.1") && apiHost !== currentHost) return fallback;
  } catch {
    return fallback;
  }

  return API_ORIGIN;
}
