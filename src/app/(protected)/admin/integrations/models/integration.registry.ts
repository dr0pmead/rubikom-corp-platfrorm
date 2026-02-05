import type { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import type { IntegrationItem } from "./integration.types";
import type { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import type { IntegrationItem } from "./integration.types";

export function getIntegrationRegistryColumns(text: (keyset: string, key: string, params?: any) => string): RegistryColumn[] {
  return [
    { id: "active", label: text("common", "active"), width: "80px", align: "left" },
    { id: "title", label: text("integrations", "col_title"), width: "2.2fr" },
    { id: "type", label: text("integrations", "col_category"), width: "1fr" }, // Partner / System
    { id: "key_status", label: text("integrations", "key_label"), width: "1fr" }, // Active / No Key
    { id: "source", label: text("integrations", "col_access"), width: "0.9fr" }, // Sync / API
    { id: "updated", label: text("common", "updated_at"), width: "1fr", align: "right" },
  ];
}

export function buildIntegrationRegistryRows(
  items: IntegrationItem[],
  handlers: {
    onOpen?: (item: IntegrationItem) => void;
    onToggleActive?: (item: IntegrationItem, next: boolean) => void;
    onDelete?: (item: IntegrationItem) => void;
    text: (keyset: string, key: string, params?: any) => string;
  },
): RegistryRowModel[] {
  const { text } = handlers;

  return items.map((integration) => {
    // Key Status Logic
    const hasKey = integration.hasKey || integration.apiKeyCount ? true : false;
    let keyBadge: { text: string; tone: "success" | "warning" | "neutral" } | null = null;

    if (hasKey) {
      keyBadge = { text: text("common", "active"), tone: "success" };
    } else if (integration.category !== "system") {
      keyBadge = { text: text("common", "no_key"), tone: "neutral" };
    }

    // Type Badge
    const isSystem = integration.accessLevel === "system";
    const typeBadge = isSystem
      ? { text: text("integrations", "source_system"), tone: "info" as const }
      : { text: text("integrations", "source_manual"), tone: "neutral" as const };

    const sourceMap: Record<string, string> = {
      system: text("integrations", "source_system"),
      manual: text("integrations", "source_manual"),
      sync: text("integrations", "source_sync"),
    };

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
          text: sourceMap[integration.source] || integration.source,
          tone: "muted"
        },
        { type: "text", text: integration.updatedAt, tone: "muted", align: "right" },
      ],
      actions: undefined,
    };
  });
}
