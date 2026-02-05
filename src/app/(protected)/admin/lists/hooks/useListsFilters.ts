import { useMemo, useState } from "react";
import type { ListItem } from "../models/list.types";

export function useListsFilters(lists: ListItem[]) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [onlySync, setOnlySync] = useState(false);

  // Lists to hide from admin UI (internal system lists)
  const hiddenListKeys = ["node_templates"];

  const filtered = useMemo(() => {
    return lists.filter((list) => {
      // Hide internal system lists
      if (hiddenListKeys.includes(list.key)) return false;

      const matchesQuery = [list.title, list.description ?? "", list.key].some((value) =>
        value.toLowerCase().includes(query.trim().toLowerCase()),
      );
      const resolvedSource = list.isSystem ? "system" : (list.syncMode === "sync" ? "sync" : "manual");
      const matchesSource = source === "all" || resolvedSource === source;
      const matchesSync = !onlySync || resolvedSource === "sync";
      return matchesQuery && matchesSource && matchesSync;
    });
  }, [lists, query, source, onlySync]);

  return {
    query,
    setQuery,
    source,
    setSource,
    onlySync,
    setOnlySync,
    filtered,
  };
}
