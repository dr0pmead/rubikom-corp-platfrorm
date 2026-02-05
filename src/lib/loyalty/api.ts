import { apiJson } from "@/lib/api/http";

export interface LoyaltyProfileResponse {
  userId: string;
  pointsBalance: number;
  levelId?: string | null;
  level?: string | null;
  discount?: number | null;
  motivationDiscount?: number | null;
  totalDiscount?: number | null;
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export async function getLoyaltyProfile(userId: string, signal?: AbortSignal): Promise<LoyaltyProfileResponse | null> {
  const data = await apiJson<LoyaltyProfileResponse>(`/api/loyalty/profiles/${encodeURIComponent(userId)}`, {
    method: "GET",
    signal,
  });
  if (!data?.userId) return null;
  return data;
}
