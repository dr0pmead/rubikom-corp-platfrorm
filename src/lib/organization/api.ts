import { apiJson } from "@/lib/api/http";

export interface OrgNodeListItem {
  id: string;
  parentId?: string | null;
  name: string;
  type: string;
  path: string;
  headUserId?: string | null;
  headAssignmentId?: string | null;
  headPositionTitle?: string | null;
}

export interface OrgNodeListOptions {
  includeDeleted?: boolean;
  includeHeads?: boolean;
  tenantId?: string;
  signal?: AbortSignal;
}

export async function listOrgNodes(options: OrgNodeListOptions = {}): Promise<OrgNodeListItem[]> {
  const { includeDeleted = false, includeHeads = false, tenantId, signal } = options;
  const queryParams = new URLSearchParams();
  if (includeDeleted) queryParams.set("includeDeleted", "true");
  if (includeHeads) queryParams.set("includeHeads", "true");
  const query = queryParams.toString() ? `?${queryParams.toString()}` : "";

  const headers: HeadersInit = {};
  if (tenantId) {
    headers["X-Tenant-ID"] = tenantId;
  }

  const data = await apiJson<any[]>(`/api/organization/nodes${query}`, {
    method: "GET",
    headers,
    signal
  });

  return (data ?? []).map((n) => ({
    id: String(n.id),
    parentId: n.parentId ? String(n.parentId) : null,
    name: String(n.name ?? ""),
    type: String(n.type ?? ""),
    path: String(n.path ?? n.Path ?? ""),
    headUserId: n.headUserId ? String(n.headUserId) : (n.HeadUserId ? String(n.HeadUserId) : null),
    headAssignmentId: n.headAssignmentId ? String(n.headAssignmentId) : (n.HeadAssignmentId ? String(n.HeadAssignmentId) : null),
    headPositionTitle: n.headPositionTitle ? String(n.headPositionTitle) : (n.HeadPositionTitle ? String(n.HeadPositionTitle) : null),
  }));
}

export interface OrgAssignment {
  tenantId: string;
  userId: string;
  nodeId: string;
  roleCode: string;
  pathSnapshot: string;
}

export async function getOrgAssignments(userId: string, signal?: AbortSignal): Promise<OrgAssignment[]> {
  const data = await apiJson<any[]>(`/api/organization/users/${encodeURIComponent(userId)}/assignments`, {
    method: "GET",
    signal,
  });
  return (data ?? []).map((a) => ({
    tenantId: String(a.tenantId ?? ""),
    userId: String(a.userId ?? ""),
    nodeId: String(a.nodeId ?? a.NodeId ?? ""),
    roleCode: String(a.roleCode ?? a.RoleCode ?? ""),
    pathSnapshot: String(a.pathSnapshot ?? a.PathSnapshot ?? ""),
  }));
}

export interface OrgNodeAssignment {
  id: string;
  userId: string;
  nodeId: string;
  positionId: string;
  role: string;
  isPrimary: boolean;
  validFrom?: string | null;
  validTo?: string | null;
  positionTitle?: string | null;
}

export async function listNodeAssignments(
  nodeId: string,
  role?: string,
  signal?: AbortSignal
): Promise<OrgNodeAssignment[]> {
  const qs = new URLSearchParams();
  if (role) qs.set("role", role);

  const data = await apiJson<any[]>(
    `/api/organization/nodes/${encodeURIComponent(nodeId)}/assignments${qs.toString() ? `?${qs}` : ""}`,
    {
      method: "GET",
      signal,
    }
  );

  return (data ?? []).map((a) => ({
    id: String(a.id ?? a.Id ?? ""),
    userId: String(a.userId ?? a.UserId ?? ""),
    nodeId: String(a.nodeId ?? a.NodeId ?? ""),
    positionId: String(a.positionId ?? a.PositionId ?? ""),
    role: String(a.role ?? a.Role ?? ""),
    isPrimary: Boolean(a.isPrimary ?? a.IsPrimary ?? false),
    validFrom: a.validFrom ?? a.ValidFrom ?? null,
    validTo: a.validTo ?? a.ValidTo ?? null,
    positionTitle: a.positionTitle ?? a.PositionTitle ?? null,
  }));
}

export interface CreateOrgNodeRequest {
  parentId?: string | null;
  name: string;
  type: string;
  attributes?: unknown;
}

export async function createOrgNode(request: CreateOrgNodeRequest, signal?: AbortSignal) {
  return await apiJson(`/api/organization/nodes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
}

export interface CreateOrgAssignmentRequest {
  userId: string;
  positionId?: string;
  nodeId?: string;
  role: "HEAD" | "DEPUTY" | "EMPLOYEE";
  validFrom?: string | null;
  validTo?: string | null;
  isPrimary?: boolean;
  ftePercent?: number;
  positionTitle?: string | null;
}

export async function createOrgAssignment(request: CreateOrgAssignmentRequest, signal?: AbortSignal) {
  return await apiJson(`/api/organization/assignments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...request,
      isPrimary: request.isPrimary ?? true,
      ftePercent: request.ftePercent ?? 100,
    }),
    signal,
  });
}

export interface UpdateOrgAssignmentRequest {
  role?: "HEAD" | "DEPUTY" | "EMPLOYEE";
  validFrom?: string | null;
  validTo?: string | null;
  isPrimary?: boolean;
  ftePercent?: number;
  isDeleted?: boolean;
}

export async function updateOrgAssignment(
  assignmentId: string,
  request: UpdateOrgAssignmentRequest,
  signal?: AbortSignal
) {
  return await apiJson(`/api/organization/assignments/${encodeURIComponent(assignmentId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
}

export interface OrgUserProfile {
  userId: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  preferredName?: string | null;
  avatarId?: string | null;
  status?: string | null;
}

export async function getOrgUserProfiles(userIds: string[], signal?: AbortSignal): Promise<Record<string, OrgUserProfile>> {
  if (userIds.length === 0) return {};

  const data = await apiJson<Record<string, OrgUserProfile>>(`/api/organization/users/profiles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userIds }),
    signal,
  });

  return data ?? {};
}

// --- Move Node ---
export interface MoveOrgNodeRequest {
  newParentId: string | null;
}

export interface MoveOrgNodeResponse {
  id: string;
  parentId: string | null;
  path: string;
}

export async function moveOrgNode(
  nodeId: string,
  request: MoveOrgNodeRequest,
  signal?: AbortSignal
): Promise<MoveOrgNodeResponse> {
  return await apiJson(`/api/organization/nodes/${encodeURIComponent(nodeId)}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
}

// --- Update Node ---
export interface UpdateOrgNodeRequest {
  name?: string;
  attributes?: Record<string, unknown>;
}

export async function updateOrgNode(
  nodeId: string,
  request: UpdateOrgNodeRequest,
  signal?: AbortSignal
) {
  return await apiJson(`/api/organization/nodes/${encodeURIComponent(nodeId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
}

// --- Delete Node (soft) ---
export async function deleteOrgNode(nodeId: string, signal?: AbortSignal) {
  return await apiJson(`/api/organization/nodes/${encodeURIComponent(nodeId)}`, {
    method: "DELETE",
    signal,
  });
}

// --- Positions ---
export interface CreatePositionRequest {
  nodeId: string;
  title: string;
  level?: number;
  reportsToPositionId?: string | null;
  attributes?: Record<string, unknown>;
}

export interface CreatePositionResponse {
  id: string;
  nodeId: string;
  title: string;
  level: number;
  reportsToPositionId?: string | null;
}

export async function createPosition(
  request: CreatePositionRequest,
  signal?: AbortSignal
): Promise<CreatePositionResponse> {
  return await apiJson(`/api/organization/positions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...request,
      level: request.level ?? 0,
    }),
    signal,
  });
}
