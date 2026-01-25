const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_RPLUS_API_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "";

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
