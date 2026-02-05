import type { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";


import type { ListItem } from "./list.types";


import { Gear } from "@gravity-ui/icons";


export function getListRegistryColumns(text: (keyset: string, key: string, params?: any) => string): RegistryColumn[] {
  return [
    { id: "title", label: text("lists", "col_title"), width: "2.2fr" },
    { id: "source", label: text("lists", "col_source"), width: "1fr" },
    { id: "count", label: text("lists", "col_items"), width: "0.8fr", align: "right" },
    { id: "created", label: text("lists", "col_created"), width: "1fr" },
  ];
}


function resolveSource(list: ListItem) {
  return list.isSystem ? "system" : (list.syncMode === "synced" ? "sync" : "manual");
}


export function buildListRegistryRows(
  lists: ListItem[],
  options: {
    onOpen: (list: ListItem) => void;
    onSettings?: (list: ListItem) => void;
    text: (keyset: string, key: string, params?: any) => string;
  }
): RegistryRowModel[] {
  const { text } = options;

  return lists.map((list) => {
    const source = resolveSource(list);
    const created = list.createdAt ? new Date(list.createdAt).toLocaleDateString("ru-RU") : "?"; // Using RU locale for now or could be dynamic

    const sourceLabelMap: Record<string, string> = {
      system: text("lists", "source_system"),
      manual: text("lists", "source_manual"),
      sync: text("lists", "source_sync")
    };

    return {
      id: list.id,
      onOpen: () => options?.onOpen(list),
      cells: [
        { type: "title", title: list.title, description: list.description ?? "" },
        { type: "text", text: sourceLabelMap[source] || source, tone: "muted" },
        { type: "text", text: `${list.itemsCount}`, tone: "muted", align: "right" },
        { type: "text", text: created, tone: "muted" },
      ],
      actions: options?.onSettings
        ? {
          secondary: [
            {
              label: text("common", "settings"),
              icon: Gear,
              onClick: () => options.onSettings?.(list),
            },
          ],
        }
        : undefined,
    };
  });
}


