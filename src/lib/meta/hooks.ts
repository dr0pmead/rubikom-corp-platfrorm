"use client";

import { useCallback, useEffect, useState } from "react";
import { createMetaEntityType, listMetaEntityTypes, listMetaFieldTypes, listMetaFields, MetaEntityType, MetaFieldDefinition, MetaFieldType } from "@/lib/meta/api";

interface UseMetaEntityTypeOptions {
  autoCreate?: boolean;
  title?: string;
  description?: string;
}

export function useMetaEntityType(entityTypeKey: string, options?: UseMetaEntityTypeOptions) {
  const [entityType, setEntityType] = useState<MetaEntityType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const types = await listMetaEntityTypes();
      const existing = types.find((item) => item.key === entityTypeKey) ?? null;
      if (existing) {
        setEntityType(existing);
        return;
      }

      if (!options?.autoCreate) {
        setEntityType(null);
        setError("entity_type_not_found");
        return;
      }

      const createResult = await createMetaEntityType({
        key: entityTypeKey,
        title: options.title ?? entityTypeKey,
        description: options.description,
        isActive: true,
      });

      if (!createResult.ok) {
        setError(createResult.error);
        setEntityType(null);
        return;
      }

      const refreshed = await listMetaEntityTypes();
      setEntityType(refreshed.find((item) => item.key === entityTypeKey) ?? null);
    } catch (err) {
      setError((err as Error).message);
      setEntityType(null);
    } finally {
      setLoading(false);
    }
  }, [entityTypeKey, options?.autoCreate, options?.description, options?.title]);

  useEffect(() => {
    void load();
  }, [load]);

  return { entityType, loading, error, reload: load };
}

export function useMetaFieldTemplates(entityTypeKey: string, options?: UseMetaEntityTypeOptions) {
  const { entityType, loading: typeLoading, error: typeError, reload: reloadType } = useMetaEntityType(entityTypeKey, options);
  const [fields, setFields] = useState<MetaFieldDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFields = useCallback(async () => {
    if (!entityType?.id) return;
    setLoading(true);
    setError(null);
    try {
      const items = await listMetaFields(entityType.id);
      setFields(items);
    } catch (err) {
      setError((err as Error).message);
      setFields([]);
    } finally {
      setLoading(false);
    }
  }, [entityType?.id]);

  useEffect(() => {
    if (!entityType?.id) return;
    void loadFields();
  }, [entityType?.id, loadFields]);

  const reload = useCallback(async () => {
    await reloadType();
    await loadFields();
  }, [reloadType, loadFields]);

  return {
    entityType,
    fields,
    setFields,
    loading: typeLoading || loading,
    error: typeError ?? error,
    reload,
  };
}

export function useMetaFieldTypes() {
  const [types, setTypes] = useState<MetaFieldType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listMetaFieldTypes();
      setTypes(items);
    } catch (err) {
      setError((err as Error).message);
      setTypes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { types, loading, error, reload: load };
}
