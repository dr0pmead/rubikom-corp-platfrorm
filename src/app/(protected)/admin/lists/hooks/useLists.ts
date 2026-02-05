import { useEffect, useState } from "react";
import { listMetaListItems, listMetaLists } from "@/lib/meta/api";
import type { ListItem } from "../models/list.types";

export function useLists() {
  const [lists, setLists] = useState<ListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoading(true);
      const metaLists = await listMetaLists();
      const withCounts = await Promise.all(
        metaLists.map(async (list) => {
          const items = await listMetaListItems(list.id);
          return {
            ...list,
            itemsCount: items.length,
          };
        }),
      );

      if (mounted) {
        setLists(withCounts);
        setLoading(false);
      }
    };

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  return {
    lists,
    loading,
  };
}
