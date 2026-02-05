import { getMetaListByKey, listMetaListItems, type MetaListItem } from "@/lib/meta/api";
import { listOrgNodes, type OrgNodeListItem } from "@/lib/organization/api";
import type { HrFieldOptions } from "@/lib/hr/fieldOptions";
import { getAuthState } from "@/lib/auth/store";
import { isValidTenantId } from "@/lib/auth/tenant";

export type SelectOption = { value: string; label: string };

type MetaListCacheEntry = {
  ts: number;
  items: MetaListItem[];
};

type MetaListOptionsCacheEntry = {
  ts: number;
  items: SelectOption[];
};

const META_LIST_TTL_MS = 60_000;
const metaListCache = new Map<string, MetaListCacheEntry>();
const metaListOptionsCache = new Map<string, MetaListOptionsCacheEntry>();
const metaListOptionsInFlight = new Map<string, Promise<SelectOption[]>>();
let orgNodesCache: { ts: number; items: OrgNodeListItem[] } | null = null;
let orgNodesInFlight: Promise<OrgNodeListItem[]> | null = null;

export async function getMetaListItemsByKey(listKey: string): Promise<MetaListItem[]> {
  const cached = metaListCache.get(listKey);
  if (cached && Date.now() - cached.ts < META_LIST_TTL_MS) return cached.items;

  const list = await getMetaListByKey(listKey);
  if (!list) {
    metaListCache.set(listKey, { ts: Date.now(), items: [] });
    return [];
  }
  const items = await listMetaListItems(list.id);
  metaListCache.set(listKey, { ts: Date.now(), items });
  return items;
}

export async function getOrgNodesCached(): Promise<OrgNodeListItem[]> {
  const { tenantId } = getAuthState();
  if (!isValidTenantId(tenantId)) return [];

  if (orgNodesCache && Date.now() - orgNodesCache.ts < META_LIST_TTL_MS) return orgNodesCache.items;
  if (orgNodesInFlight) return orgNodesInFlight;

  orgNodesInFlight = (async () => {
    const items = await listOrgNodes({ tenantId });
    orgNodesCache = { ts: Date.now(), items };
    return items;
  })();

  try {
    return await orgNodesInFlight;
  } finally {
    orgNodesInFlight = null;
  }
}

export function buildOrgNodeOptions(
  nodes: OrgNodeListItem[],
  dataSource: NonNullable<HrFieldOptions["dataSource"]>,
  values: Record<string, unknown>,
): SelectOption[] {
  const nodeType = (dataSource.nodeType || "").toLowerCase();
  const parentFieldKey = dataSource.parentFieldKey;
  const parentValue = parentFieldKey ? values[parentFieldKey] : undefined;
  const parentId = parentFieldKey
    ? Array.isArray(parentValue)
      ? String(parentValue[0] ?? "")
      : parentValue == null
        ? ""
        : String(parentValue)
    : "";

  return nodes
    .filter((node) => {
      if (parentFieldKey && !parentId) return false;
      if (parentFieldKey && node.parentId !== parentId) return false;
      if (nodeType && node.type.toLowerCase() !== nodeType) return false;
      return true;
    })
    .map((node) => ({ value: node.id, label: node.name }));
}

export async function resolveMetaListOptions(
  dataSource: NonNullable<HrFieldOptions["dataSource"]>,
): Promise<SelectOption[]> {
  const listKey = dataSource.listKey;
  if (!listKey) return [];
  const valueField = (dataSource.valueField || "id").toLowerCase();
  const labelField = (dataSource.labelField || "title").toLowerCase();
  const cacheKey = `${listKey}|${valueField}|${labelField}`;
  const cached = metaListOptionsCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < META_LIST_TTL_MS) return cached.items;
  const inFlight = metaListOptionsInFlight.get(cacheKey);
  if (inFlight) return await inFlight;

  const loadPromise = (async () => {
    const items = await getMetaListItemsByKey(listKey);
    const options = items
      .filter((item) => item.isActive !== false)
      .map((item) => {
        const value = resolveMetaListItemField(item, valueField);
        const label = resolveMetaListItemField(item, labelField);
        return {
          value: value ?? item.id,
          label: label ?? item.title ?? item.code ?? item.id,
        };
      });
    metaListOptionsCache.set(cacheKey, { ts: Date.now(), items: options });
    return options;
  })();

  metaListOptionsInFlight.set(cacheKey, loadPromise);
  try {
    return await loadPromise;
  } finally {
    metaListOptionsInFlight.delete(cacheKey);
  }
}

function resolveMetaListItemField(item: MetaListItem, field: string): string | null {
  if (field === "id") return item.id;
  if (field === "code") return item.code;
  if (field === "title") return item.title;
  if (field === "externalid") return item.externalId ?? null;
  if (item.valueJson) {
    try {
      const parsed = JSON.parse(item.valueJson);
      if (parsed && typeof parsed === "object" && field in parsed) {
        const value = (parsed as Record<string, unknown>)[field];
        if (value === null || value === undefined) return null;
        return String(value);
      }
    } catch {
      return null;
    }
  }
  return null;
}
