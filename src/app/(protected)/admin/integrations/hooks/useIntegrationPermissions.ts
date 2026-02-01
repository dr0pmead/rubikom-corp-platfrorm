"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getIntegrationKeyPermissions,
  getIntegrationPermissions,
  updateIntegrationKeyPermissions,
  type IntegrationPermissionItem,
} from "@/lib/integration/api";

function normalizePermission(item: IntegrationPermissionItem): IntegrationPermissionItem {
  const name = item.name?.trim() || item.id;
  const category = item.category?.trim() || "Общее";
  return { ...item, name, category };
}

export function useIntegrationPermissions(apiKeyId?: string | null) {
  const [allPermissions, setAllPermissions] = useState<IntegrationPermissionItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [initial, setInitial] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedAllRef = useRef(false);

  const loadAll = useCallback(async () => {
    if (loadedAllRef.current) return;
    try {
      const res = await getIntegrationPermissions();
      const items = (res ?? []).map(normalizePermission);
      setAllPermissions(items);
      loadedAllRef.current = true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить права");
    }
  }, []);

  const loadForKey = useCallback(async () => {
    if (!apiKeyId) {
      setSelected([]);
      setInitial([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await getIntegrationKeyPermissions(apiKeyId);
      const ids = res.permissionIds ?? [];
      setSelected(ids);
      setInitial(ids);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить права ключа");
      setSelected([]);
      setInitial([]);
    } finally {
      setIsLoading(false);
    }
  }, [apiKeyId]);

  const toggle = useCallback((permissionId: string) => {
    setSelected((prev) =>
      prev.includes(permissionId)
        ? prev.filter((id) => id !== permissionId)
        : [...prev, permissionId],
    );
  }, []);

  const save = useCallback(async () => {
    if (!apiKeyId) return { ok: false, error: "Ключ не выбран" };
    setIsSaving(true);
    setError(null);

    const result = await updateIntegrationKeyPermissions(apiKeyId, selected);
    if (!result.ok) {
      setIsSaving(false);
      setError(result.error);
      return { ok: false, error: result.error };
    }

    setInitial(selected);
    setIsSaving(false);
    return { ok: true };
  }, [apiKeyId, selected]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    void loadForKey();
  }, [loadForKey]);

  const grouped = useMemo(() => {
    const map = new Map<string, IntegrationPermissionItem[]>();
    allPermissions.forEach((permission) => {
      const key = permission.category ?? "Общее";
      const list = map.get(key) ?? [];
      list.push(permission);
      map.set(key, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], "ru"));
  }, [allPermissions]);

  const isDirty = useMemo(() => {
    if (selected.length !== initial.length) return true;
    const set = new Set(selected);
    return initial.some((id) => !set.has(id));
  }, [selected, initial]);

  return {
    allPermissions,
    grouped,
    selected,
    toggle,
    isDirty,
    isLoading,
    isSaving,
    error,
    save,
  };
}
