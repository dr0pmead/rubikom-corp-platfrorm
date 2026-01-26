import { apiJson } from "@/lib/api/http";
import type { UserSession } from "./types";

export async function getUserSessions(userId: string, signal?: AbortSignal): Promise<UserSession[]> {
    const res = await apiJson<{ sessions: UserSession[] }>(`/api/users/${encodeURIComponent(userId)}/sessions`, {
        method: "GET",
        signal,
    });
    return res.sessions || [];
}

export async function revokeAllSessions(userId: string): Promise<void> {
    await apiJson(`/api/users/${encodeURIComponent(userId)}/sessions`, {
        method: "DELETE",
    });
}
