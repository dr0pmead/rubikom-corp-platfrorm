import type { PageFilterItem } from "@/components/rplus-ui/PageFilters";
import { LIST_CATEGORIES } from "./list.constants";

interface ListFiltersParams {
  category: string;
  setCategory: (value: string) => void;
  onlySync: boolean;
  setOnlySync: (value: boolean) => void;
}

export function buildListFilters({ category, setCategory, onlySync, setOnlySync }: ListFiltersParams): PageFilterItem[] {
  return [
    {
      id: "category",
      label: "Категория",
      value: category,
      onChange: setCategory,
      options: [
        { value: "all", label: "Все категории" },
        ...LIST_CATEGORIES.map((item) => ({ value: item.id, label: item.label })),
      ],
    },
    {
      id: "onlySync",
      label: "Только синхронизируемые",
      checked: onlySync,
      onChange: setOnlySync,
    },
  ];
}
