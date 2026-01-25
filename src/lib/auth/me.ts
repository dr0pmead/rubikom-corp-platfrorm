import { apiFetch, apiJson } from "@/lib/api/http";

export interface MeResponse {
  id: string;
  tenantId: string;
  permissions: string[];
  version: number;
}

export async function fetchMe(signal?: AbortSignal): Promise<MeResponse> {
  const readMeOnce = async (): Promise<Partial<MeResponse> & { authenticated?: boolean }> =>
    await apiJson<Partial<MeResponse> & { authenticated?: boolean }>(
      "/api/users/me",
      {
        method: "GET",
        signal,
      },
      false,
    );

  const normalize = (data: Partial<MeResponse>): MeResponse => ({
    id: data.id ?? "",
    tenantId: data.tenantId ?? "",
    permissions: Array.isArray(data.permissions) ? data.permissions : [],
    version: typeof data.version === "number" ? data.version : 0,
  });

  // Cookie-auth nuance: `/api/users/me` is allow-anonymous and returns 200 with `authenticated=false`
  // when the access token cookie is missing/expired. In that case we must attempt a silent refresh
  // (refresh cookie is HttpOnly) and re-fetch `/me` once before declaring the session invalid.
  const first = await readMeOnce();
  if (first.id && first.authenticated !== false) return normalize(first);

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

  if (!refreshed.ok) return normalize(first);

  const second = await readMeOnce();
  return normalize(second);
}
