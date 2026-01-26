import { apiFetch } from "@/lib/api/http";
import type { HrProfileResponse, HrProfileResult, UpsertHrProfileRequest } from "./types";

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

    if (res.status === 404) return { status: "missing" };
    if (res.status === 401 || res.status === 403) return { status: "forbidden" };
    if (!res.ok) return { status: "error", message: `Request failed (${res.status})`, statusCode: res.status };

    const data = (await res.json()) as HrProfileResponse;
    if (!data?.userId) return { status: "error", message: "Invalid response" };
    return { status: "ok", profile: data };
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
