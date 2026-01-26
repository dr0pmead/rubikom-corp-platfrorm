import { apiJson } from "@/lib/api/http";

export async function linkHrProfile(userId: string, employeeId: string): Promise<void> {
    await apiJson(`/api/users/${encodeURIComponent(userId)}/hr-link`, {
        method: "POST",
        body: JSON.stringify({ employeeId }),
    });
}

export async function unlinkHrProfile(userId: string): Promise<void> {
    await apiJson(`/api/users/${encodeURIComponent(userId)}/hr-link`, {
        method: "DELETE",
    });
}
