import { ApiError, apiJson } from "@/lib/api/http";
import type { AccessUserRoleAssignment, EffectivePermissionsResponse, RoleItem } from "./types";

export async function getAllRoles(signal?: AbortSignal): Promise<RoleItem[]> {
    try {
        return await apiJson<RoleItem[]>("/api/access/roles", { method: "GET", signal });
    } catch (e: unknown) {
        if (e instanceof ApiError && e.status === 404) {
            return await apiJson<RoleItem[]>("/api/access/api/access/roles", { method: "GET", signal });
        }
        throw e;
    }
}

export async function getUserPermissions(
    userId: string,
    tenantId?: string,
    signal?: AbortSignal,
): Promise<EffectivePermissionsResponse> {
    const query = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : "";
    return await apiJson<EffectivePermissionsResponse>(`/api/users/${encodeURIComponent(userId)}/permissions${query}`, {
        method: "GET",
        signal,
    });
}

export async function getUserRoles(userId: string, signal?: AbortSignal): Promise<AccessUserRoleAssignment[]> {
    const path = `/api/access/users/${encodeURIComponent(userId)}/roles`;
    try {
        const res = await apiJson<{ items: AccessUserRoleAssignment[] }>(path, { method: "GET", signal });
        return res.items || [];
    } catch (e: unknown) {
        if (e instanceof ApiError && e.status === 404) {
            const res = await apiJson<{ items: AccessUserRoleAssignment[] }>(`/api/access/api/access/users/${encodeURIComponent(userId)}/roles`, {
                method: "GET",
                signal,
            });
            return res.items || [];
        }
        throw e;
    }
}

export async function addUserRole(
    userId: string,
    roleCode: string,
    opts?: { tenantId?: string; nodeId?: string; pathSnapshot?: string },
): Promise<void> {
    const payload = {
        roleCode,
        tenantId: opts?.tenantId,
        nodeId: opts?.nodeId,
        pathSnapshot: opts?.pathSnapshot,
    };

    try {
        await apiJson(`/api/access/users/${encodeURIComponent(userId)}/roles`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
    } catch (e: unknown) {
        if (e instanceof ApiError && e.status === 404) {
            await apiJson(`/api/access/api/access/users/${encodeURIComponent(userId)}/roles`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            return;
        }
        throw e;
    }
}

export async function removeUserRole(userId: string, roleCode: string, opts?: { tenantId?: string; nodeId?: string }): Promise<void> {
    const query = new URLSearchParams();
    if (opts?.tenantId) query.set("tenantId", opts.tenantId);
    if (opts?.nodeId) query.set("nodeId", opts.nodeId);
    const qs = query.toString();

    const path = `/api/access/users/${encodeURIComponent(userId)}/roles/${encodeURIComponent(roleCode)}${qs ? `?${qs}` : ""}`;
    try {
        await apiJson(path, { method: "DELETE" });
    } catch (e: unknown) {
        if (e instanceof ApiError && e.status === 404) {
            await apiJson(`/api/access/api/access/users/${encodeURIComponent(userId)}/roles/${encodeURIComponent(roleCode)}${qs ? `?${qs}` : ""}`, {
                method: "DELETE",
            });
            return;
        }
        throw e;
    }
}
