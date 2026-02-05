import { getApiOriginFallback } from "@/lib/api/origin";
import { getAuthState } from "@/lib/auth/store";
import { isValidTenantId } from "@/lib/auth/tenant";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function resolveApiUrl(input: string): string {
  if (/^https?:\/\//i.test(input)) return input;

  const base = getApiOriginFallback().replace(/\/+$/, "");
  if (!base) return input;

  if (input.startsWith("/api/") || input.startsWith("/swagger") || input.startsWith("/openapi"))
    return `${base}${input}`;

  return input;
}

let refreshInFlight: Promise<boolean> | null = null;
let refreshFailureCooldownUntilMs = 0;

async function tryRefresh(): Promise<boolean> {
  const now = Date.now();
  if (now < refreshFailureCooldownUntilMs) return false;

  if (refreshInFlight) return await refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(resolveApiUrl("/api/auth/refresh"), {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: {
          "X-Auth-Mode": "cookie",
        },
      });

      if (!res.ok) {
        refreshFailureCooldownUntilMs = Date.now() + 5_000;
      }

      return res.ok;
    } catch {
      refreshFailureCooldownUntilMs = Date.now() + 5_000;
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return await refreshInFlight;
}

export async function apiFetch(input: string, init: RequestInit = {}, attemptRefresh = true): Promise<Response> {
  const headers = new Headers(init.headers);
  const { tenantId } = getAuthState();
  if (isValidTenantId(tenantId) && !headers.has("X-Tenant-ID")) {
    headers.set("X-Tenant-ID", tenantId);
  }

  const res = await fetch(resolveApiUrl(input), {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (res.status !== 401 || !attemptRefresh) return res;

  const refreshed = await tryRefresh();
  if (!refreshed) return res;

  return await fetch(resolveApiUrl(input), {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
}

export async function apiJson<T>(input: string, init: RequestInit = {}, attemptRefresh = true): Promise<T> {
  const res = await apiFetch(input, init, attemptRefresh);
  if (res.ok) return (await res.json()) as T;

  const body = await res.json().catch(() => ({}));
  const message = (body as any)?.error || `Request failed (${res.status})`;
  throw new ApiError(message, res.status, (body as any)?.code);
}
