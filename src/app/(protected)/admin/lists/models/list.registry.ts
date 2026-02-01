import type { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import type { ListItem } from "./list.types";
import { SOURCE_LABELS, SYNC_LABELS } from "./list.constants";

export const LIST_REGISTRY_COLUMNS: RegistryColumn[] = [
  { id: "title", label: "Название", width: "2.2fr" },
  { id: "source", label: "Источник", width: "0.9fr" },
  { id: "entity", label: "Сущность", width: "1.1fr" },
  { id: "count", label: "Записи", width: "0.8fr", align: "right" },
  { id: "updated", label: "Состояние", width: "1.2fr" },
  { id: "actions", label: "", width: "0.8fr", align: "right" },
];

export function buildListRegistryRows(lists: ListItem[], options?: { onOpen: (list: ListItem) => void }): RegistryRowModel[] {
  return lists.map((list) => {
    const statusText = list.source === "sync"
      ? `${SYNC_LABELS[list.syncStatus ?? "ok"]} · ${list.updatedAt}`
      : `Обновлено · ${list.updatedAt}`;

    return {
      id: list.id,
      onOpen: () => options?.onOpen(list),
      cells: [
        { type: "title", title: list.title, description: list.description },
        { type: "text", text: SOURCE_LABELS[list.source], tone: "muted" },
        { type: "text", text: list.entity, tone: "muted" },
        { type: "text", text: `${list.itemsCount} записей`, tone: "muted", align: "right" },
        { type: "text", text: statusText, tone: "muted" },
      ],
    };
  });
}
