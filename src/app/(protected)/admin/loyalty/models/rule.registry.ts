import type { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import type { LoyaltyGraphRuleDto } from "@/lib/loyalty/graph";

export const getLoyaltyRuleColumns = (text: (keyset: string, key: string) => string): RegistryColumn[] => [
  { id: "title", label: text("loyalty", "col_rule"), width: "3fr" },
  { id: "source", label: text("loyalty", "col_source"), width: "1fr" },
  { id: "topic", label: text("loyalty", "col_topic"), width: "1.5fr" },
  { id: "priority", label: text("loyalty", "col_priority"), width: "0.8fr", align: "right" },
  { id: "status", label: text("loyalty", "col_status"), width: "1.2fr" },
  { id: "updated", label: text("loyalty", "col_updated"), width: "1.5fr" },
];

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
};

export const buildGraphRuleRows = (
  rules: LoyaltyGraphRuleDto[],
  opts: {
    onOpen: (rule: LoyaltyGraphRuleDto) => void;
    onToggleActive: (rule: LoyaltyGraphRuleDto, next: boolean) => void;
    text: (keyset: string, key: string) => string;
  },
): RegistryRowModel[] =>
  rules.map((rule) => {
    // Basic heuristics for System rules since isSystem is not on DTO yet
    const isSystem = rule.topic.startsWith("system.") || rule.name.startsWith("System:");

    // Clean name presentation
    const cleanName = rule.name.replace(/^System:\s*/i, "");

    return {
      id: rule.id,
      onOpen: () => opts.onOpen(rule),
      cells: [
        {
          type: "title",
          title: cleanName,
          description: rule.description || rule.topic,
        },
        {
          type: "text",
          text: isSystem ? opts.text("loyalty", "system") : opts.text("loyalty", "manual"),
          tone: isSystem ? "muted" : "default",
        },
        { type: "text", text: rule.topic || "—" },
        { type: "text", text: String(rule.priority ?? "—"), align: "right" },
        {
          type: "badge",
          text: rule.isActive ? opts.text("loyalty", "active") : opts.text("loyalty", "paused"),
          tone: rule.isActive ? "success" : "neutral",
        },
        { type: "text", text: formatDate(rule.updatedAt), tone: "muted" },
      ],
      actions: isSystem ? undefined : {
        primary: {
          label: rule.isActive ? opts.text("loyalty", "pause") : opts.text("loyalty", "activate"),
          onClick: () => opts.onToggleActive(rule, !rule.isActive),
        },
      },
    };
  });

