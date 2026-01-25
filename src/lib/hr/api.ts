import { apiFetch } from "@/lib/api/http";

export interface HrProfileResponse {
  userId: string;
  iin?: string | null;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  gender?: string | null;
  birthDate?: string | null; // YYYY-MM-DD
  citizenship?: string | null;
  hireDate?: string | null; // YYYY-MM-DD
  status?: string | null;
  personalEmail?: string | null;
  personalPhone?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type HrProfileResult =
  | { status: "ok"; profile: HrProfileResponse }
  | { status: "missing" }
  | { status: "forbidden" }
  | { status: "error"; message: string; statusCode?: number };

export async function getHrProfile(userId: string, signal?: AbortSignal): Promise<HrProfileResult> {
  const url = `/api/hr/profiles/${encodeURIComponent(userId)}`;

  const res = await apiFetch(
    url,
    {
      method: "GET",
      signal,
    },
    true,
  );

  // In the current platform model, HR profile is mandatory for staff users.
  // 404 can still happen for legacy users or if provisioning is temporarily delayed.
  if (res.status === 404) return { status: "missing" };
  if (res.status === 401 || res.status === 403) return { status: "forbidden" };
  if (!res.ok) return { status: "error", message: `Request failed (${res.status})`, statusCode: res.status };

  const data = (await res.json()) as HrProfileResponse;
  if (!data?.userId) return { status: "error", message: "Invalid response" };
  return { status: "ok", profile: data };
}

export interface UpsertHrProfileRequest {
  iin?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
  birthDate?: string | null; // YYYY-MM-DD
  hireDate?: string | null; // YYYY-MM-DD
  status?: string | null;
}

export async function upsertHrProfile(
  userId: string,
  request: UpsertHrProfileRequest,
  signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const url = `/api/hr/profiles/${encodeURIComponent(userId)}`;

  const res = await apiFetch(
    url,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    },
    true,
  );

  if (res.ok) return { ok: true };

  let error = `Request failed (${res.status})`;
  try {
    const json = (await res.json()) as { error?: string };
    if (json?.error) error = json.error;
  } catch {
    // ignore
  }

  return { ok: false, status: res.status, error };
}
