import { ApiError, apiFetch, apiJson } from "@/lib/api/http";
import type { CreateUserRequest, CreateUserResponse, GatewayAuthUserInfo, UpdateUserRequest } from "./types";

export async function createUser(request: CreateUserRequest): Promise<CreateUserResponse> {
    const res = await apiFetch(
        "/api/users",
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
        },
        true,
    );

    if (res.ok) return (await res.json()) as CreateUserResponse;

    const bodyUnknown: unknown = await res.json().catch(() => ({}));
    const body = (typeof bodyUnknown === "object" && bodyUnknown !== null ? (bodyUnknown as Record<string, unknown>) : {}) as Record<
        string,
        unknown
    >;

    const err = typeof body.error === "string" ? body.error : undefined;
    const code = typeof body.code === "string" ? body.code : undefined;

    if (err === "invalid_request" && Array.isArray(body.missing)) {
        const missing = (body.missing as unknown[]).map((x) => String(x)).filter(Boolean);
        throw new ApiError(`Р—Р°РїРѕР»РЅРёС‚Рµ РѕР±СЏР·Р°С‚РµР»СЊРЅС‹Рµ РїРѕР»СЏ: ${missing.join(", ")}`, res.status, code);
    }

    throw new ApiError(err || `Request failed (${res.status})`, res.status, code);
}

export async function updateUser(userId: string, patch: UpdateUserRequest, signal?: AbortSignal): Promise<void> {
    await apiJson(
        `/api/users/${encodeURIComponent(userId)}`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
            signal,
        },
        true,
    );
}

export async function getAuthUserInfo(userId: string, signal?: AbortSignal): Promise<GatewayAuthUserInfo | null> {
    const data = await apiJson<GatewayAuthUserInfo>(`/api/users/${encodeURIComponent(userId)}/auth`, {
        method: "GET",
        signal,
    });
    if (!data?.userId) return null;
    return data;
}
