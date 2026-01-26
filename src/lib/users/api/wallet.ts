import { apiJson } from "@/lib/api/http";
import type { WalletSummaryResponse } from "./types";

export async function getWalletSummary(userId: string, signal?: AbortSignal): Promise<WalletSummaryResponse | null> {
    const data = await apiJson<WalletSummaryResponse>(`/api/users/${encodeURIComponent(userId)}/wallet`, {
        method: "GET",
        signal,
    });
    if (!data?.userId) return null;
    return data;
}
