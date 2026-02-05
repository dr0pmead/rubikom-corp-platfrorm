import { apiFetch } from "@/lib/api/http";

export interface MetaEntityType {
  id: string;
  key: string;
  title: string;
  description?: string | null;
  isSystem: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface MetaFieldDefinition {
  id: string;
  entityTypeId: string;
  key: string;
  title: string;
  dataType: string;
  order: number;
  isRequired: boolean;
  isSystem: boolean;
  isActive: boolean;
  optionsJson?: string | null;
  validationJson?: string | null;
  referenceSourceJson?: string | null;
  createdAt?: string;
}

export interface MetaFieldType {
  id: string;
  key: string;
  title: string;
  description?: string | null;
  uiSchemaJson?: string | null;
  isSystem: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface MetaList {
  id: string;
  entityTypeId?: string | null;
  key: string;
  title: string;
  description?: string | null;
  syncMode?: string | null;
  isSystem: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface MetaListItem {
  id: string;
  code: string;
  title: string;
  valueJson?: string | null;
  externalId?: string | null;
  organizationNodeId?: string | null;
  isActive: boolean;
  order: number;
  createdAt?: string;
}

const ENTITY_TYPES_CACHE_TTL_MS = 5_000;
let entityTypesCache: { data: MetaEntityType[]; ts: number } | null = null;
let entityTypesInFlight: Promise<MetaEntityType[]> | null = null;

export async function listMetaEntityTypes(): Promise<MetaEntityType[]> {
  const now = Date.now();
  if (entityTypesCache && now - entityTypesCache.ts < ENTITY_TYPES_CACHE_TTL_MS) {
    return entityTypesCache.data;
  }

  if (entityTypesInFlight) return entityTypesInFlight;

  entityTypesInFlight = (async () => {
    const res = await apiFetch("/api/meta/entity-types");
    if (!res.ok) {
      if (entityTypesCache) return entityTypesCache.data;
      return [];
    }
    const data = (await res.json()) as MetaEntityType[];
    entityTypesCache = { data, ts: Date.now() };
    return data;
  })();

  try {
    return await entityTypesInFlight;
  } finally {
    entityTypesInFlight = null;
  }
}

export async function createMetaEntityType(payload: {
  key: string;
  title: string;
  description?: string;
  isActive?: boolean;
}): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const res = await apiFetch("/api/meta/entity-types", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Key: payload.key,
      Title: payload.title,
      Description: payload.description,
      IsActive: payload.isActive ?? true,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json()) as { id?: string };
  entityTypesCache = null;
  return { ok: true, id: String(data.id ?? "") };
}

export async function listMetaFields(entityTypeId: string): Promise<MetaFieldDefinition[]> {
  const res = await apiFetch(`/api/meta/fields?entityTypeId=${entityTypeId}`);
  if (!res.ok) return [];
  return (await res.json()) as MetaFieldDefinition[];
}

export async function listMetaFieldTypes(): Promise<MetaFieldType[]> {
  const res = await apiFetch("/api/meta/field-types");
  if (!res.ok) return [];
  return (await res.json()) as MetaFieldType[];
}

export async function listMetaLists(options?: { includeScanFields?: boolean }): Promise<MetaList[]> {
  const res = await apiFetch("/api/meta/lists");
  if (!res.ok) return [];
  const items = (await res.json()) as MetaList[];
  if (options?.includeScanFields) return items;
  return items.filter((item) => String(item.key ?? "").toLowerCase() !== "scan_fields");
}

export async function createMetaList(payload: {
  key: string;
  title: string;
  description?: string;
  syncMode?: string;
  isActive?: boolean;
}): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const res = await apiFetch("/api/meta/lists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Key: payload.key,
      Title: payload.title,
      Description: payload.description,
      SyncMode: payload.syncMode,
      IsActive: payload.isActive ?? true,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json()) as { id?: string };
  return { ok: true, id: String(data.id ?? "") };
}

export async function updateMetaList(
  id: string,
  payload: {
    key?: string;
    title?: string;
    description?: string | null;
    syncMode?: string;
    isActive?: boolean;
  },
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/meta/lists/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Key: payload.key,
      Title: payload.title,
      Description: payload.description ?? null,
      SyncMode: payload.syncMode,
      IsActive: payload.isActive,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function deleteMetaList(id: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/meta/lists/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function createMetaField(payload: {
  entityTypeId: string;
  key: string;
  title: string;
  dataType: string;
  order?: number;
  isRequired?: boolean;
  isActive?: boolean;
  optionsJson?: string | null;
  validationJson?: string | null;
  referenceSourceJson?: string | null;
}): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const res = await apiFetch("/api/meta/fields", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      EntityTypeId: payload.entityTypeId,
      Key: payload.key,
      Title: payload.title,
      DataType: payload.dataType,
      Order: payload.order ?? 0,
      IsRequired: payload.isRequired ?? false,
      IsActive: payload.isActive ?? true,
      OptionsJson: payload.optionsJson ?? null,
      ValidationJson: payload.validationJson ?? null,
      ReferenceSourceJson: payload.referenceSourceJson ?? null,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json()) as { id?: string };
  return { ok: true, id: String(data.id ?? "") };
}

export async function updateMetaField(
  id: string,
  payload: {
    key?: string;
    title?: string;
    dataType?: string;
    order?: number;
    isRequired?: boolean;
    isActive?: boolean;
    optionsJson?: string | null;
    validationJson?: string | null;
    referenceSourceJson?: string | null;
  },
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/meta/fields/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Key: payload.key,
      Title: payload.title,
      DataType: payload.dataType,
      Order: payload.order,
      IsRequired: payload.isRequired,
      IsActive: payload.isActive,
      OptionsJson: payload.optionsJson ?? null,
      ValidationJson: payload.validationJson ?? null,
      ReferenceSourceJson: payload.referenceSourceJson ?? null,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function deleteMetaField(id: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/meta/fields/${id}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function getMetaListByKey(key: string): Promise<MetaList | null> {
  const res = await apiFetch(`/api/meta/lists/by-key/${encodeURIComponent(key)}`);
  if (!res.ok) return null;
  return (await res.json()) as MetaList;
}

export async function listMetaListItems(listId: string, orgNodeId?: string): Promise<MetaListItem[]> {
  let url = `/api/meta/lists/${encodeURIComponent(listId)}/items`;
  if (orgNodeId) url += `?orgNodeId=${encodeURIComponent(orgNodeId)}`;
  const res = await apiFetch(url);
  if (!res.ok) return [];
  return (await res.json()) as MetaListItem[];
}

export async function createMetaListItem(
  listId: string,
  payload: {
    code: string;
    title: string;
    valueJson?: string | null;
    externalId?: string | null;
    organizationNodeId?: string | null;
    isActive?: boolean;
    order?: number;
  },
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/meta/lists/${encodeURIComponent(listId)}/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Code: payload.code,
      Title: payload.title,
      ValueJson: payload.valueJson ?? null,
      ExternalId: payload.externalId ?? null,
      OrganizationNodeId: payload.organizationNodeId ?? null,
      IsActive: payload.isActive ?? true,
      Order: payload.order ?? 0,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json()) as { id?: string };
  return { ok: true, id: String(data.id ?? "") };
}

export async function updateMetaListItem(
  itemId: string,
  payload: {
    code?: string;
    title?: string;
    valueJson?: string | null;
    externalId?: string | null;
    isActive?: boolean;
    order?: number;
  },
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/meta/lists/items/${encodeURIComponent(itemId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      Code: payload.code,
      Title: payload.title,
      ValueJson: payload.valueJson ?? null,
      ExternalId: payload.externalId ?? null,
      IsActive: payload.isActive,
      Order: payload.order,
    }),
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

export async function deleteMetaListItem(itemId: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const res = await apiFetch(`/api/meta/lists/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
  }

  return { ok: true };
}

/**
 * Get list items by list key (convenience function for positions, etc.)
 * @param listKey - The key of the list (e.g., "positions")
 * @param orgNodeId - Optional org node ID to filter items by
 * @returns Array of list items or empty if list not found
 */
export async function getMetaListItemsByKey(listKey: string, orgNodeId?: string): Promise<MetaListItem[]> {
  const list = await getMetaListByKey(listKey);
  if (!list) return [];
  return listMetaListItems(list.id, orgNodeId);
}
