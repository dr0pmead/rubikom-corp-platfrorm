import type { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import type { IntegrationItem } from "./integration.types";
import { INTEGRATION_SOURCE_LABELS, INTEGRATION_STATUS_LABELS } from "./integration.constants";

export const INTEGRATION_REGISTRY_COLUMNS: RegistryColumn[] = [
  { id: "active", label: "Актив.", width: "80px", align: "left" },
  { id: "title", label: "Интеграция", width: "2.2fr" },
  { id: "type", label: "Тип", width: "1fr" }, // Partner / System
  { id: "key_status", label: "Ключ", width: "1fr" }, // Active / No Key
  { id: "source", label: "Режим", width: "0.9fr" }, // Sync / API
  { id: "updated", label: "Обновлено", width: "1fr", align: "right" },
];

export function buildIntegrationRegistryRows(
  items: IntegrationItem[],
  handlers?: {
    onOpen?: (item: IntegrationItem) => void;
    onToggleActive?: (item: IntegrationItem, next: boolean) => void;
    onDelete?: (item: IntegrationItem) => void;
  },
): RegistryRowModel[] {
  return items.map((integration) => {
    // Key Status Logic
    const hasKey = integration.hasKey || integration.apiKeyCount ? true : false;
    let keyBadge: { text: string; tone: "success" | "warning" | "neutral" } | null = null;

    if (hasKey) {
      keyBadge = { text: "Активен", tone: "success" };
    } else if (integration.category !== "system") {
      keyBadge = { text: "Нет ключа", tone: "neutral" };
    }

    // Type Badge
    const isSystem = integration.accessLevel === "system";
    const typeBadge = isSystem
      ? { text: "Система", tone: "info" as const }
      : { text: "Партнер", tone: "neutral" as const };

    return {
      id: integration.id,
      onOpen: handlers?.onOpen ? () => handlers.onOpen?.(integration) : undefined,
      cells: [
        {
          type: "switch",
          checked: integration.status !== "paused",
          onCheckedChange: (checked) => handlers?.onToggleActive?.(integration, checked),
          align: "left",
        },
        { type: "title", title: integration.title, description: integration.description },
        {
          type: "badge",
          text: typeBadge.text,
          tone: typeBadge.tone
        },
        {
          type: "badge",
          text: keyBadge?.text ?? "—",
          tone: keyBadge?.tone ?? "default"
        },
        {
          type: "text",
          text: INTEGRATION_SOURCE_LABELS[integration.source],
          tone: "muted"
        },
        { type: "text", text: integration.updatedAt, tone: "muted", align: "right" },
      ],
      // Actions removed as requested
      actions: undefined,
    };
  });
}
