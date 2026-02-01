import { useMemo, useState } from "react";
import type { ListItem } from "../models/list.types";

export function useListsFilters(lists: ListItem[]) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [onlySync, setOnlySync] = useState(false);

  const filtered = useMemo(() => {
    return lists.filter((list) => {
      const matchesQuery = [list.title, list.description ?? "", list.entity].some((value) =>
        value.toLowerCase().includes(query.trim().toLowerCase()),
      );
      const matchesCategory = category === "all" || list.category === category;
      const matchesSync = !onlySync || list.source === "sync";
      return matchesQuery && matchesCategory && matchesSync;
    });
  }, [lists, query, category, onlySync]);

  return {
    query,
    setQuery,
    category,
    setCategory,
    onlySync,
    setOnlySync,
    filtered,
  };
}
