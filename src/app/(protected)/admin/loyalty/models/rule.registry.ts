import type { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import type { LoyaltyGraphRuleDto } from "@/lib/loyalty/graph";

export const LOYALTY_RULE_COLUMNS: RegistryColumn[] = [
  { id: "title", label: "Правило", width: "3fr" },
  { id: "source", label: "Источник", width: "1fr" },
  { id: "topic", label: "Событие", width: "1.5fr" },
  { id: "priority", label: "Приоритет", width: "0.8fr", align: "right" },
  { id: "status", label: "Статус", width: "1.2fr" },
  { id: "updated", label: "Обновлено", width: "1.5fr" },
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
          text: isSystem ? "Система" : "Вручную",
          tone: isSystem ? "muted" : "default",
        },
        { type: "text", text: rule.topic || "—" },
        { type: "text", text: String(rule.priority ?? "—"), align: "right" },
        {
          type: "badge",
          text: rule.isActive ? "Активно" : "Пауза",
          tone: rule.isActive ? "success" : "neutral",
        },
        { type: "text", text: formatDate(rule.updatedAt), tone: "muted" },
      ],
      actions: isSystem ? undefined : {
        primary: {
          label: rule.isActive ? "Пауза" : "Запустить",
          onClick: () => opts.onToggleActive(rule, !rule.isActive),
        },
      },
    };
  });

