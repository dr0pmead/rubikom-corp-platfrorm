import { apiFetch, apiJson } from "@/lib/api/http";
import { isValidTenantId } from "@/lib/auth/tenant";

const ME_CACHE_TTL_MS = 2000;
let inFlightMe: Promise<MeResponse> | null = null;
let lastMe: { value: MeResponse; at: number } | null = null;

export interface MeResponse {
  id: string;
  tenantId: string;
  permissions: string[];
  version: number;
  preferences?: {
    advancedMode?: boolean;
  };
}

export async function fetchMe(signal?: AbortSignal): Promise<MeResponse> {
  if (lastMe && Date.now() - lastMe.at < ME_CACHE_TTL_MS) {
    return lastMe.value;
  }

  if (inFlightMe) return inFlightMe;

  const readMeOnce = async (): Promise<Partial<MeResponse> & { authenticated?: boolean }> => {
    const res = await apiFetch(
      "/api/users/me",
      {
        method: "GET",
        signal,
      },
      true,
    );

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        return { authenticated: false };
      }
      return {};
    }

    return (await res.json().catch(() => ({}))) as Partial<MeResponse> & { authenticated?: boolean };
  };

  const normalize = (data: Partial<MeResponse>): MeResponse => ({
    id: data.id ?? "",
    tenantId: data.tenantId ?? "",
    permissions: Array.isArray(data.permissions) ? data.permissions : [],
    version: typeof data.version === "number" ? data.version : 0,
    preferences: data.preferences,
  });

  // Cookie-auth nuance: `/api/users/me` is allow-anonymous and returns 200 with `authenticated=false`
  // when the access token cookie is missing/expired. In that case we must attempt a silent refresh
  // (refresh cookie is HttpOnly) and re-fetch `/me` once before declaring the session invalid.
  const run = async (): Promise<MeResponse> => {
    const first = await readMeOnce();
    const normalizedFirst = normalize(first);
    if (normalizedFirst.id && first.authenticated !== false && isValidTenantId(normalizedFirst.tenantId)) {
      return normalizedFirst;
    }

    // If we didn't get a valid session, try a silent refresh once and re-fetch.
    const refreshed = await apiFetch(
      "/api/auth/refresh",
      {
        method: "POST",
        signal,
        headers: {
          "X-Auth-Mode": "cookie",
        },
      },
      false,
    );

    if (!refreshed.ok) return normalizedFirst;

    const second = await readMeOnce();
    return normalize(second);
  };

  inFlightMe = run()
    .then((result) => {
      lastMe = { value: result, at: Date.now() };
      return result;
    })
    .finally(() => {
      inFlightMe = null;
    });

  return inFlightMe;
}

export async function updateMyPreferences(payload: { advancedMode: boolean }): Promise<{ advancedMode: boolean }> {
  const res = await apiJson<{ preferences?: { advancedMode?: boolean } }>(
    "/api/users/me",
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
    true,
  );

  return {
    advancedMode: res?.preferences?.advancedMode ?? payload.advancedMode,
  };
}
