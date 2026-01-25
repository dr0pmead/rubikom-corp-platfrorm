import { apiJson } from "@/lib/api/http";

export interface OrgNodeListItem {
  id: string;
  parentId?: string | null;
  name: string;
  type: string;
  path: string;
}

export async function listOrgNodes(includeDeleted = false, signal?: AbortSignal): Promise<OrgNodeListItem[]> {
  const query = includeDeleted ? "?includeDeleted=true" : "";
  const data = await apiJson<any[]>(`/api/organization/nodes${query}`, { method: "GET", signal });
  return (data ?? []).map((n) => ({
    id: String(n.id),
    parentId: n.parentId ? String(n.parentId) : null,
    name: String(n.name ?? ""),
    type: String(n.type ?? ""),
    path: String(n.path ?? n.Path ?? ""),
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
