import { useMemo, useState } from "react";
import type { IntegrationItem } from "../models/integration.types";

export function useIntegrationsFilters(items: IntegrationItem[]) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all"); // active / inactive
  const [accessLevel, setAccessLevel] = useState("all"); // system / limited
  const [hasKey, setHasKey] = useState("all"); // all / yes / no
  const [onlySync, setOnlySync] = useState(false);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesQuery = [item.title, item.description, item.provider, item.entity]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query.toLowerCase()));

      const matchesCategory = category === "all" || item.category === category;
      // Status filter maps to isActive instead of internal status state for broader check
      const matchesStatus = status === "all" || (status === "active" ? item.isActive : !item.isActive);
      const matchesAccess = accessLevel === "all" || item.accessLevel === accessLevel;

      const itemHasKey = Boolean(item.apiKeyCount && item.apiKeyCount > 0) || item.hasKey;
      const matchesKey = hasKey === "all"
        ? true
        : hasKey === "yes" ? itemHasKey : !itemHasKey;

      const matchesSync = !onlySync || item.source === "sync";

      return matchesQuery && matchesCategory && matchesStatus && matchesAccess && matchesKey && matchesSync;
    });
  }, [items, query, category, status, accessLevel, hasKey, onlySync]);

  return {
    query,
    setQuery,
    category,
    setCategory,
    status,
    setStatus,
    accessLevel,
    setAccessLevel,
    hasKey,
    setHasKey,
    onlySync,
    setOnlySync,
    filtered,
  };
}
