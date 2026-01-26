import { apiJson } from "@/lib/api/http";

export async function changePassword(userId: string, newPassword: string): Promise<void> {
    await apiJson(`/api/users/${encodeURIComponent(userId)}/password`, {
        method: "PUT",
        body: JSON.stringify({ password: newPassword }),
    });
}

export async function resetTwoFactor(userId: string): Promise<void> {
    await apiJson(`/api/users/${encodeURIComponent(userId)}/2fa/reset`, {
        method: "POST",
    });
}

export async function blockUser(userId: string, reason?: string): Promise<void> {
    await apiJson(`/api/users/${encodeURIComponent(userId)}/block`, {
        method: "POST",
        body: JSON.stringify({ reason }),
    });
}

export async function unblockUser(userId: string): Promise<void> {
    await apiJson(`/api/users/${encodeURIComponent(userId)}/unblock`, {
        method: "POST",
    });
}
