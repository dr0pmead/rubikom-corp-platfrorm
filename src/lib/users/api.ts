import { ApiError, apiFetch, apiJson } from "@/lib/api/http";

export interface CreateUserRequest {
  login: string;
  email: string;
  phone: string;
  password: string;
  firstName: string;
  lastName: string;
  middleName?: string;

  roleCode?: string;

  iin?: string;
  birthDate?: string; // YYYY-MM-DD
  hireDate?: string; // YYYY-MM-DD

  organizationNodeId?: string; // guid
  positionTitle?: string;
  organizationRole?: "EMPLOYEE" | "DEPUTY" | "HEAD";
}

export interface RoleItem {
  id: string;
  code: string;
  name: string;
}

export async function getAllRoles(signal?: AbortSignal): Promise<RoleItem[]> {
  return await apiJson<RoleItem[]>("/api/access/roles", {
    method: "GET",
    signal,
  });
}

export interface CreateUserResponse {
  userId: string;
}

export async function createUser(request: CreateUserRequest): Promise<CreateUserResponse> {
  const res = await apiFetch(
    "/api/users",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    },
    true,
  );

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
    throw new ApiError(`Заполните обязательные поля: ${missing.join(", ")}`, res.status, code);
  }

  throw new ApiError(err || `Request failed (${res.status})`, res.status, code);
}

export interface GatewayAuthUserInfo {
  userId: string;
  login: string;
  email: string;
  phoneHash?: string;
  isBlocked: boolean;
  isActive: boolean;
}

export async function getAuthUserInfo(userId: string, signal?: AbortSignal): Promise<GatewayAuthUserInfo | null> {
  const data = await apiJson<GatewayAuthUserInfo>(`/api/users/${encodeURIComponent(userId)}/auth`, {
    method: "GET",
    signal,
  });
  if (!data?.userId) return null;
  return data;
}

export interface WalletSummaryResponse {
  userId: string;
  balance: number;
  history: Array<{
    operationId: string;
    amount: number;
    status: string;
    source?: string;
    createdAt?: string;
    description?: string;
  }>;
}

export async function getWalletSummary(userId: string, signal?: AbortSignal): Promise<WalletSummaryResponse | null> {
  const data = await apiJson<WalletSummaryResponse>(`/api/users/${encodeURIComponent(userId)}/wallet`, {
    method: "GET",
    signal,
  });
  if (!data?.userId) return null;
  return data;
}

export interface EffectivePermissionsResponse {
  userId: string;
  tenantId: string;
  permissions: string[];
  version: number;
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

// --- Roles ---
export interface AccessUserRoleAssignment {
  tenantId: string;
  nodeId: string;
  roleCode: string;
  roleName?: string | null;
  pathSnapshot?: string | null;
}

export async function getUserRoles(userId: string, signal?: AbortSignal): Promise<AccessUserRoleAssignment[]> {
  const res = await apiJson<{ items: AccessUserRoleAssignment[] }>(`/api/access/users/${encodeURIComponent(userId)}/roles`, {
    method: "GET",
    signal,
  });
  return res.items || [];
}

export async function addUserRole(
  userId: string,
  roleCode: string,
  opts?: { tenantId?: string; nodeId?: string; pathSnapshot?: string },
): Promise<void> {
  await apiJson(`/api/access/users/${encodeURIComponent(userId)}/roles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      roleCode,
      tenantId: opts?.tenantId,
      nodeId: opts?.nodeId,
      pathSnapshot: opts?.pathSnapshot,
    }),
  });
}

export async function removeUserRole(userId: string, roleCode: string, opts?: { tenantId?: string; nodeId?: string }): Promise<void> {
  const query = new URLSearchParams();
  if (opts?.tenantId) query.set("tenantId", opts.tenantId);
  if (opts?.nodeId) query.set("nodeId", opts.nodeId);
  const qs = query.toString();

  await apiJson(`/api/access/users/${encodeURIComponent(userId)}/roles/${encodeURIComponent(roleCode)}${qs ? `?${qs}` : ""}`, {
    method: "DELETE",
  });
}

// --- Sessions ---
export interface UserSession {
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  lastActiveAt: string;
}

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

// --- Security ---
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

// --- Status ---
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

// --- HR Linking ---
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

