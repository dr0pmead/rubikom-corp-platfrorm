import { apiFetch, apiJson } from "@/lib/api/http";

export interface IntegrationPartnerItem {
  id: string;
  name: string;
  description?: string | null;
  accessLevel?: "system" | "limited";
  isActive?: boolean;
  isDiscountPartner?: boolean;
  profileFields?: string[];
  createdAt?: string;
  apiKeyCount?: number;
  metadata?: Record<string, any>; // New field
}

// ... existing interfaces ...

export interface IntegrationPartnersResponse {
  items: IntegrationPartnerItem[];
  totalCount: number;
}

export interface IntegrationApiKeyItem {
  id: string;
  partnerId?: string | null;
  environment?: string;
  status?: string;
  createdAt?: string;
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  prefix?: string;
}

export interface IntegrationApiKeysResponse {
  items: IntegrationApiKeyItem[];
  totalCount: number;
}

export interface IntegrationPermissionItem {
  id: string;
  name: string;
  description?: string;
  category?: string;
  isActive?: boolean;
}

export interface IntegrationLogEntry {
  id: string;
  timestamp: string;
  eventType: string;
  severity: string;
  actor: string;
  action: string;
  resource: string;
  requestMethod?: string | null;
  requestPath?: string | null;
  statusCode?: number | null;
  durationMs?: number | null;
  clientIp?: string | null;
  partnerId?: string | null;
  apiKeyId?: string | null;
  errorMessage?: string | null;
}

export interface IntegrationLogsResponse {
  items: IntegrationLogEntry[];
  totalCount: number;
}

export interface IntegrationStatsSummaryRow {
  scope: string;
  endpoint: string;
  statusCode: number;
  count: number;
  errorCount: number;
  avgLatencyMs: number;
  maxLatencyMs: number;
}

export interface IntegrationStatsSummaryResponse {
  from: string;
  to: string;
  items: IntegrationStatsSummaryRow[];
}

export interface IntegrationKeyPermissionsResponse {
  apiKeyId: string;
  permissionIds: string[];
}

export interface CreateIntegrationPartnerRequest {
  name: string;
  description?: string;
  isDiscountPartner?: boolean;
  accessLevel?: "system" | "limited";
}

export type CreateIntegrationPartnerResult =
  | {
    ok: true;
    id?: string;
  }
  | {
    ok: false;
    status: number;
    error: string;
  };

export async function getIntegrationPartners(): Promise<IntegrationPartnersResponse> {
  return await apiJson<IntegrationPartnersResponse>("/api/integration/partners");
}

export async function getIntegrationKeys(partnerId?: string): Promise<IntegrationApiKeysResponse> {
  const query = partnerId ? `?partnerId=${partnerId}` : "";
  return await apiJson<IntegrationApiKeysResponse>(`/api/integration/keys${query}`);
}

export async function getIntegrationPermissions(): Promise<IntegrationPermissionItem[]> {
  return await apiJson<IntegrationPermissionItem[]>("/api/integration/permissions/all");
}

export async function getIntegrationKeyPermissions(apiKeyId: string): Promise<IntegrationKeyPermissionsResponse> {
  return await apiJson<IntegrationKeyPermissionsResponse>(`/api/integration/permissions/partners/${apiKeyId}/permissions`);
}

export async function updateIntegrationKeyPermissions(
  apiKeyId: string,
  permissionIds: string[],
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/integration/permissions/partners/${apiKeyId}/permissions`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      PermissionIds: permissionIds,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function createIntegrationPartner(payload: CreateIntegrationPartnerRequest): Promise<CreateIntegrationPartnerResult> {
  const res = await apiFetch("/api/integration/partners", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Name: payload.name,
      Description: payload.description ?? null,
      IsDiscountPartner: payload.isDiscountPartner ?? false,
      AccessLevel: payload.accessLevel ?? "limited",
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  const location = res.headers.get("Location") ?? res.headers.get("location");
  const idFromLocation = location?.split("/").filter(Boolean).at(-1);
  let idFromBody: string | undefined;
  try {
    const body = (await res.clone().json()) as { id?: string; Id?: string };
    idFromBody = body.id ?? body.Id;
  } catch {
    idFromBody = undefined;
  }
  return { ok: true, id: idFromLocation ?? idFromBody };
}

export interface CreateIntegrationApiKeyRequest {
  partnerId: string;
  environment: "Live" | "Test";
  expiresAt?: string | null;
}

export interface CreateIntegrationApiKeyResponse {
  id: string;
  key: string;
  secret: string;
  createdAt?: string;
  expiresAt?: string | null;
  status?: string;
}

export async function createIntegrationApiKey(
  payload: CreateIntegrationApiKeyRequest,
): Promise<{ ok: true; data: CreateIntegrationApiKeyResponse } | { ok: false; status: number; error: string }> {
  const env = payload.environment?.toLowerCase() === "test" ? "test" : "live";
  const prefix = `rp_${env}_v1_sk_`;
  const res = await apiFetch("/api/integration/keys", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      PartnerId: payload.partnerId,
      Prefix: prefix,
      Environment: env,
      ExpiresAt: payload.expiresAt ?? null,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json()) as {
    Id?: string;
    Key?: string;
    Secret?: string;
    CreatedAt?: string;
    ExpiresAt?: string | null;
    Status?: string;
    id?: string;
    key?: string;
    secret?: string;
    createdAt?: string;
    expiresAt?: string | null;
    status?: string;
  };

  return {
    ok: true,
    data: {
      id: String(data.Id ?? data.id ?? ""),
      key: String(data.Key ?? data.key ?? ""),
      secret: String(data.Secret ?? data.secret ?? ""),
      createdAt: data.CreatedAt ?? data.createdAt,
      expiresAt: data.ExpiresAt ?? data.expiresAt ?? null,
      status: data.Status ?? data.status,
    },
  };
}

export async function revokeIntegrationApiKey(
  apiKeyId: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/integration/keys/${apiKeyId}/revoke`, {
    method: "POST",
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function rotateIntegrationApiKey(
  apiKeyId: string,
): Promise<{ ok: true; data: CreateIntegrationApiKeyResponse } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/integration/keys/${apiKeyId}/rotate`, {
    method: "POST",
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json()) as {
    Id?: string;
    Key?: string;
    Secret?: string;
    CreatedAt?: string;
    ExpiresAt?: string | null;
    Status?: string;
    id?: string;
    key?: string;
    secret?: string;
    createdAt?: string;
    expiresAt?: string | null;
    status?: string;
  };

  return {
    ok: true,
    data: {
      id: String(data.Id ?? data.id ?? ""),
      key: String(data.Key ?? data.key ?? ""),
      secret: String(data.Secret ?? data.secret ?? ""),
      createdAt: data.CreatedAt ?? data.createdAt,
      expiresAt: data.ExpiresAt ?? data.expiresAt ?? null,
      status: data.Status ?? data.status,
    },
  };
}

export async function updateIntegrationPartner(
  partnerId: string,
  payload: {
    name?: string;
    description?: string | null;
    isDiscountPartner?: boolean;
    accessLevel?: "system" | "limited";
    isActive?: boolean;
    profileFields?: string[];
    metadata?: Record<string, any>;
  },
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/integration/partners/${partnerId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Name: payload.name,
      Description: payload.description ?? null,
      IsDiscountPartner: payload.isDiscountPartner,
      AccessLevel: payload.accessLevel,
      IsActive: payload.isActive,
      ProfileFields: payload.profileFields,
      Metadata: payload.metadata, // New field
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function requestIntegrationKey(
  partnerId: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/integration/partners/${partnerId}/request-key`, {
    method: "POST",
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function deleteIntegrationPartner(
  partnerId: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/integration/partners/${partnerId}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function getIntegrationLogs(params: {
  partnerId?: string;
  apiKeyId?: string;
  since?: string;
  until?: string;
  limit?: number;
  eventType?: string;
  action?: string;
  statusCode?: number;
}): Promise<IntegrationLogsResponse> {
  const query = new URLSearchParams();
  if (params.partnerId) query.set("partnerId", params.partnerId);
  if (params.apiKeyId) query.set("apiKeyId", params.apiKeyId);
  if (params.since) query.set("since", params.since);
  if (params.until) query.set("until", params.until);
  if (typeof params.limit === "number") query.set("limit", String(params.limit));
  if (params.eventType) query.set("eventType", params.eventType);
  if (params.action) query.set("action", params.action);
  if (typeof params.statusCode === "number") query.set("statusCode", String(params.statusCode));

  return await apiJson<IntegrationLogsResponse>(
    `/api/integration/admin/logs${query.toString() ? `?${query}` : ""}`,
  );
}

export async function scanIntegration(payload: {
  qrToken: string;
  apiKey: string;
  signature?: string;
  signatureTimestamp?: string;
  contextHeaders?: {
    scanContext?: string;
    contextId?: string;
    deviceId?: string;
    deviceType?: string;
    traceId?: string;
  };
}): Promise<{ ok: true; data: any; status: number } | { ok: false; status: number; error: any }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Integration-Key": payload.apiKey,
  };

  if (payload.signature) headers["X-Scan-Signature"] = payload.signature;
  if (payload.signatureTimestamp) headers["X-Scan-Timestamp"] = payload.signatureTimestamp;
  if (payload.contextHeaders?.scanContext) headers["x-scan-context"] = payload.contextHeaders.scanContext;
  if (payload.contextHeaders?.contextId) headers["x-context-id"] = payload.contextHeaders.contextId;
  if (payload.contextHeaders?.deviceId) headers["x-device-id"] = payload.contextHeaders.deviceId;
  if (payload.contextHeaders?.deviceType) headers["x-device-type"] = payload.contextHeaders.deviceType;
  if (payload.contextHeaders?.traceId) headers["x-trace-id"] = payload.contextHeaders.traceId;

  const res = await apiFetch("/api/integration/v1/scan", {
    method: "POST",
    headers,
    body: JSON.stringify({ qrToken: payload.qrToken }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, status: res.status, error: body };
  }

  return { ok: true, status: res.status, data: body };
}

export async function getIntegrationStatsSummary(params: {
  partnerId?: string;
  scope?: string;
  endpoint?: string;
  env?: string;
  from?: string;
  to?: string;
}): Promise<IntegrationStatsSummaryResponse> {
  const query = new URLSearchParams();
  if (params.partnerId) query.set("partnerId", params.partnerId);
  if (params.scope) query.set("scope", params.scope);
  if (params.endpoint) query.set("endpoint", params.endpoint);
  if (params.env) query.set("env", params.env);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);

  return await apiJson<IntegrationStatsSummaryResponse>(
    `/api/integration/admin/stats/summary${query.toString() ? `?${query}` : ""}`,
  );
}
