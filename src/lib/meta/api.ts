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
  isActive: boolean;
  order: number;
  createdAt?: string;
}

export async function listMetaEntityTypes(): Promise<MetaEntityType[]> {
  const res = await apiFetch("/api/meta/entity-types");
  if (!res.ok) return [];
  return (await res.json()) as MetaEntityType[];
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

export async function listMetaListItems(listId: string): Promise<MetaListItem[]> {
  const res = await apiFetch(`/api/meta/lists/${encodeURIComponent(listId)}/items`);
  if (!res.ok) return [];
  return (await res.json()) as MetaListItem[];
}
