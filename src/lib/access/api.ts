import { API_ORIGIN } from "@/lib/api/origin";
import { apiJson } from "@/lib/api/http";

export interface EffectiveRightsResponse {
  userId: string;
  tenantId: string;
  permissions: Record<string, boolean>;
  version: number;
}

export async function getEffectiveRights(
  tenantId?: string,
): Promise<EffectiveRightsResponse> {
  const query = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : "";
  const data = await apiJson<EffectiveRightsResponse>(
    `${API_ORIGIN}/api/access/effective-rights${query}`,
    { method: "GET" },
    true,
  );
  return {
    userId: data?.userId ?? "",
    tenantId: data?.tenantId ?? "",
    permissions: data?.permissions ?? {},
    version: data?.version ?? 0,
  };
}
