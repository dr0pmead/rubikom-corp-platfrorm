"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createIntegrationApiKey,
  getIntegrationKeys,
  revokeIntegrationApiKey,
  rotateIntegrationApiKey,
  type IntegrationApiKeyItem,
} from "@/lib/integration/api";

function sortByCreated(keys: IntegrationApiKeyItem[]) {
  return [...keys].sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });
}

export interface CreateIntegrationKeyPayload {
  partnerId: string;
  environment: "Live" | "Test";
  expiresAt?: string | null;
}

export interface CreateIntegrationKeyResult {
  ok: boolean;
  error?: string;
  key?: string;
}

export function useIntegrationKeys(partnerId?: string | null) {
  const [keys, setKeys] = useState<IntegrationApiKeyItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    if (!partnerId) {
      setKeys([]);
      setIsLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);

    try {
      const res = await getIntegrationKeys(partnerId);
      setKeys(sortByCreated(res.items ?? []));
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : "Не удалось загрузить ключи");
      setKeys([]);
    } finally {
      setIsLoading(false);
    }
  }, [partnerId]);

  const createKey = useCallback(
    async (payload: CreateIntegrationKeyPayload): Promise<CreateIntegrationKeyResult> => {
      if (keys.length > 0) {
        return { ok: false, error: "Ключ уже создан для этой интеграции" };
      }

      const result = await createIntegrationApiKey({
        partnerId: payload.partnerId,
        environment: payload.environment,
        expiresAt: payload.expiresAt ?? null,
      });

      if (!result.ok) {
        return { ok: false, error: result.error };
      }

      await reload();
      return { ok: true, key: result.data.key };
    },
    [reload, keys.length],
  );

  const activeKey = useMemo(() => keys[0], [keys]);

  useEffect(() => {
    void reload();
    return () => abortRef.current?.abort();
  }, [keys.length, reload]);

  const revokeKey = useCallback(
    async (apiKeyId: string): Promise<{ ok: boolean; error?: string }> => {
      const result = await revokeIntegrationApiKey(apiKeyId);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      await reload();
      return { ok: true };
    },
    [reload],
  );

  const rotateKey = useCallback(
    async (apiKeyId: string): Promise<{ ok: boolean; error?: string; key?: string }> => {
      const result = await rotateIntegrationApiKey(apiKeyId);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      await reload();
      return { ok: true, key: result.data.key };
    },
    [reload],
  );

  return {
    keys,
    activeKey,
    isLoading,
    error,
    reload,
    createKey,
    revokeKey,
    rotateKey,
  };
}
