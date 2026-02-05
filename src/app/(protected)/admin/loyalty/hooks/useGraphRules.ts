"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import {
  LoyaltyGraphRuleDto,
  listGraphRules,
  createGraphRule,
  changeGraphRuleStatus,
  CreateGraphRuleRequest,
} from "@/lib/loyalty/graph";

export function useGraphRules() {
  const [rules, setRules] = useState<LoyaltyGraphRuleDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await listGraphRules(signal);
      setRules(data);
    } catch (error) {
      toast.error("Не удалось загрузить правила лояльности");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const createRule = useCallback(async (payload: CreateGraphRuleRequest) => {
    const created = await createGraphRule(payload);
    if (!created) {
      toast.error("Не удалось создать правило");
      return null;
    }
    setRules((prev) => [created, ...prev]);
    return created;
  }, []);

  const setRuleStatus = useCallback(async (id: string, isActive: boolean) => {
    const ok = await changeGraphRuleStatus(id, { isActive });
    if (!ok) {
      toast.error("Не удалось обновить статус");
      return false;
    }
    setRules((prev) => prev.map((rule) => (rule.id === id ? { ...rule, isActive } : rule)));
    return true;
  }, []);

  return {
    rules,
    loading,
    reload: load,
    createRule,
    setRuleStatus,
  };
}
