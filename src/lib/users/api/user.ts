import { ApiError, apiFetch, apiJson } from "@/lib/api/http";
import type { CreateUserRequest, CreateUserResponse, GatewayAuthUserInfo, UpdateUserRequest, UserListItem, UsersListResponse } from "./types";

export async function listUsers(query?: string, page = 1, pageSize = 20): Promise<UsersListResponse> {
    const qs = new URLSearchParams();
    qs.set("pageNumber", String(page));
    qs.set("pageSize", String(pageSize));
    if (query) qs.set("q", query);

    const res = await apiJson<UsersListResponse>(`/api/users?${qs.toString()}`, {
        method: "GET",
    });
    return res;
}

export async function createUser(request: CreateUserRequest): Promise<CreateUserResponse> {
    // Users are created via Auth API through Next.js proxy
    // Auth API publishes UserCreated events -> Users Service consumes them
    // Users are created via Auth API through Next.js proxy
    // Auth API publishes UserCreated events -> Users Service consumes them
    const res = await fetch(
        "/api/users/create",
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
        }
    );

    if (!res.ok) {
        const errorText = await res.text();
        try {
            const errorJson = JSON.parse(errorText);
            throw new ApiError(errorJson.error || "Failed to create user", res.status, errorJson.code);
        } catch (e) {
            if (e instanceof ApiError) throw e;
            throw new ApiError("Failed to create user", res.status);
        }
    }

    return await res.json();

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
        throw new ApiError(`Fill the required fields: ${missing.join(", ")}`, res.status, code);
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

export async function getUser(userId: string): Promise<UserListItem> {
    const res = await apiJson<UserListItem>(`/api/users/${encodeURIComponent(userId)}`, {
        method: "GET",
    });
    return res;
}

export async function deleteUser(userId: string, signal?: AbortSignal): Promise<void> {
    await apiJson(
        `/api/users/${encodeURIComponent(userId)}`,
        {
            method: "DELETE",
            signal,
        },
        true,
    );
}

export async function terminateUser(userId: string, reason?: string, signal?: AbortSignal): Promise<void> {
    await apiJson(
        `/api/users/${encodeURIComponent(userId)}/terminate`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reason: reason || "Уволен" }),
            signal,
        },
        true,
    );
}
