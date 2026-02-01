import { apiJson } from "@/lib/api/http";

export interface LoyaltyGraphRuleDto {
  id: string;
  name: string;
  topic: string;
  priority: number;
  isActive: boolean;
  maxExecutions?: number | null;
  executionsCount?: number;
  graph: unknown;
  variables?: unknown;
  isSystem?: boolean;
  systemKey?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateGraphRuleRequest {
  name: string;
  topic: string;
  priority: number;
  isActive: boolean;
  maxExecutions?: number | null;
  graph: unknown;
  variables?: unknown;
  description?: string | null;
}

export interface UpdateGraphRuleRequest extends CreateGraphRuleRequest {}

export interface ChangeGraphRuleStatusRequest {
  isActive: boolean;
}

export interface UpdateGraphRuleVariablesRequest {
  variables: unknown;
}

export async function listGraphRules(signal?: AbortSignal): Promise<LoyaltyGraphRuleDto[]> {
  const data = await apiJson<LoyaltyGraphRuleDto[]>("/api/loyalty/graph-rules", {
    method: "GET",
    signal,
  });
  return Array.isArray(data) ? data : [];
}

export async function getGraphRule(id: string, signal?: AbortSignal): Promise<LoyaltyGraphRuleDto | null> {
  const data = await apiJson<LoyaltyGraphRuleDto>(`/api/loyalty/graph-rules/${encodeURIComponent(id)}`, {
    method: "GET",
    signal,
  });
  return data?.id ? data : null;
}

export async function createGraphRule(request: CreateGraphRuleRequest, signal?: AbortSignal): Promise<LoyaltyGraphRuleDto | null> {
  const data = await apiJson<LoyaltyGraphRuleDto>("/api/loyalty/graph-rules", {
    method: "POST",
    body: JSON.stringify(request),
    signal,
  });
  return data?.id ? data : null;
}

export async function updateGraphRule(id: string, request: UpdateGraphRuleRequest, signal?: AbortSignal): Promise<boolean> {
  const data = await apiJson(`/api/loyalty/graph-rules/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(request),
    signal,
  });
  return data !== null;
}

export async function updateGraphRuleVariables(id: string, request: UpdateGraphRuleVariablesRequest, signal?: AbortSignal): Promise<boolean> {
  const data = await apiJson(`/api/loyalty/graph-rules/${encodeURIComponent(id)}/variables`, {
    method: "PUT",
    body: JSON.stringify(request),
    signal,
  });
  return data !== null;
}

export async function changeGraphRuleStatus(id: string, request: ChangeGraphRuleStatusRequest, signal?: AbortSignal): Promise<boolean> {
  const data = await apiJson(`/api/loyalty/graph-rules/${encodeURIComponent(id)}/status`, {
    method: "POST",
    body: JSON.stringify(request),
    signal,
  });
  return data !== null;
}
