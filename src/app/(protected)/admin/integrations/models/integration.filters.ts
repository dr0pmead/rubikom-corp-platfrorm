import type { PageFilterItem } from "@/components/rplus-ui/PageFilters";
import { INTEGRATION_CATEGORIES } from "./integration.constants";

interface IntegrationFiltersParams {
  category: string;
  setCategory: (value: string) => void;
  status: string;
  setStatus: (value: string) => void;
  accessLevel: string;
  setAccessLevel: (value: string) => void;
  hasKey: string;
  setHasKey: (value: string) => void;
  onlySync: boolean;
  setOnlySync: (value: boolean) => void;
}

export function buildIntegrationFilters({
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
}: IntegrationFiltersParams): PageFilterItem[] {
  return [
    {
      id: "accessLevel",
      label: "Тип доступа",
      value: accessLevel,
      onChange: setAccessLevel,
      width: 160,
      options: [
        { value: "all", label: "Все типы" },
        { value: "system", label: "Системные" },
        { value: "limited", label: "Партнерские" },
      ],
    },
    {
      id: "status",
      label: "Активность",
      value: status,
      onChange: setStatus,
      width: 140,
      options: [
        { value: "all", label: "Любая" },
        { value: "active", label: "Активна" },
        { value: "inactive", label: "Отключена" },
      ],
    },
    {
      id: "hasKey",
      label: "Наличие ключа",
      value: hasKey,
      onChange: setHasKey,
      width: 140,
      options: [
        { value: "all", label: "Не важно" },
        { value: "yes", label: "Есть ключ" },
        { value: "no", label: "Без ключа" },
      ],
    },
    {
      id: "category",
      label: "Категория",
      value: category,
      onChange: setCategory,
      width: 160,
      options: [
        { value: "all", label: "Все категории" },
        ...INTEGRATION_CATEGORIES.map((item) => ({ value: item.id, label: item.label })),
      ],
    },
    {
      id: "onlySync",
      label: "Только синхронизации",
      checked: onlySync,
      onChange: setOnlySync,
    },
  ];
}
