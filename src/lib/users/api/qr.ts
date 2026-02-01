import { apiJson } from "@/lib/api/http";

export interface IssueQrTokenResponse {
  token: string;
  expiresAt?: string;
  ttlSeconds?: number;
}

export async function issueQrToken(userId?: string): Promise<IssueQrTokenResponse> {
  const path = userId
    ? `/api/users/qr/issue/${encodeURIComponent(userId)}`
    : "/api/users/qr/issue";

  return await apiJson<IssueQrTokenResponse>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
}
