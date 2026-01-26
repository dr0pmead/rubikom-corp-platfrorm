import { API_ORIGIN } from "@/lib/api/origin";
import { ApiError, apiJson } from "@/lib/api/http";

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

export interface PermissionCatalogItem {
  id: string;
  title?: string | null;
  description?: string | null;
  resource?: string | null;
  action?: string | null;
  status?: string | null;
  appId?: string | null;
  sourceService?: string | null;
}

export async function getPermissionCatalog(opts?: {
  q?: string;
  includeDeprecated?: boolean;
  appId?: string;
  signal?: AbortSignal;
}): Promise<PermissionCatalogItem[]> {
  const qs = new URLSearchParams();
  if (opts?.q) qs.set("q", opts.q);
  if (opts?.appId) qs.set("appId", opts.appId);
  if (opts?.includeDeprecated) qs.set("includeDeprecated", "true");

  const url = `${API_ORIGIN}/api/access/permissions${qs.toString() ? `?${qs.toString()}` : ""}`;
  const raw = await apiJson<unknown>(url, { method: "GET", signal: opts?.signal }, true);

  // Gateway: { items: Permission[] } OR Access service: Permission[]
  const items: unknown =
    raw && typeof raw === "object" && !Array.isArray(raw) && "items" in raw ? (raw as any).items : raw;

  if (!Array.isArray(items)) return [];

  return items
    .map((x) => (typeof x === "object" && x !== null ? (x as any) : null))
    .filter(Boolean)
    .map((x) => ({
      id: String(x.id ?? x.permissionId ?? ""),
      title: x.title ?? null,
      description: x.description ?? null,
      resource: x.resource ?? null,
      action: x.action ?? null,
      status: x.status ?? null,
      appId: x.appId ?? x.applicationId ?? null,
      sourceService: x.sourceService ?? null,
    }))
    .filter((x) => x.id.length > 0);
}

export interface AccessRoleItem {
  id: string;
  code: string;
  name: string;
}

async function apiJsonWithFallback<T>(path: string, init: RequestInit, fallbackPath: string): Promise<T> {
  try {
    return await apiJson<T>(`${API_ORIGIN}${path}`, init, true);
  } catch (e: unknown) {
    // When Gateway upstreams are not path-prefixed, proxied Access endpoints can require /api/access/api/access/*
    if (e instanceof ApiError && e.status === 404) {
      return await apiJson<T>(`${API_ORIGIN}${fallbackPath}`, init, true);
    }
    throw e;
  }
}

export async function listAccessRoles(signal?: AbortSignal): Promise<AccessRoleItem[]> {
  return await apiJsonWithFallback<AccessRoleItem[]>(
    "/api/access/roles",
    { method: "GET", signal },
    "/api/access/api/access/roles",
  );
}

export async function createAccessRole(code: string, name: string): Promise<AccessRoleItem> {
  return await apiJsonWithFallback<AccessRoleItem>(
    "/api/access/roles",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, name }),
    },
    "/api/access/api/access/roles",
  );
}

export interface AccessPolicyItem {
  id: string;
  tenantId: string;
  roleCode: string;
  permissionId: string;
  effect: "ALLOW" | "DENY";
  scopeType: string;
  priority: number;
  conditionExpression?: string | null;
  requiredAuthLevel?: number | null;
  maxAuthAgeSeconds?: number | null;
  createdAt?: string | null;
}

export async function listPolicies(opts?: {
  roleCode?: string;
  tenantId?: string;
  signal?: AbortSignal;
}): Promise<AccessPolicyItem[]> {
  const qs = new URLSearchParams();
  if (opts?.roleCode) qs.set("roleCode", opts.roleCode);
  if (opts?.tenantId) qs.set("tenantId", opts.tenantId);

  return await apiJsonWithFallback<AccessPolicyItem[]>(
    `/api/access/policies${qs.toString() ? `?${qs.toString()}` : ""}`,
    { method: "GET", signal: opts?.signal },
    `/api/access/api/access/policies${qs.toString() ? `?${qs.toString()}` : ""}`,
  );
}

export async function createPolicy(request: {
  roleCode: string;
  permissionId: string;
  effect: "ALLOW" | "DENY";
  priority?: number;
  tenantId?: string;
}): Promise<{ id: string }> {
  const payload = {
    roleCode: request.roleCode,
    permissionId: request.permissionId,
    effect: request.effect,
    scopeType: "GLOBAL",
    priority: request.priority ?? 0,
    tenantId: request.tenantId ?? "",
    conditionExpression: null,
    requiredAuthLevel: null,
    maxAuthAgeSeconds: null,
    applicationId: null,
    supportedContexts: null,
  };

  const res = await apiJsonWithFallback<{ id: string }>(
    "/api/access/policies",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
    "/api/access/api/access/policies",
  );

  return { id: res.id };
}

export async function updatePolicy(
  id: string,
  patch: { effect?: "ALLOW" | "DENY"; priority?: number },
): Promise<void> {
  await apiJsonWithFallback(
    `/api/access/policies/${encodeURIComponent(id)}`,
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) },
    `/api/access/api/access/policies/${encodeURIComponent(id)}`,
  );
}

export async function deletePolicy(id: string): Promise<void> {
  await apiJsonWithFallback(
    `/api/access/policies/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    `/api/access/api/access/policies/${encodeURIComponent(id)}`,
  );
}
