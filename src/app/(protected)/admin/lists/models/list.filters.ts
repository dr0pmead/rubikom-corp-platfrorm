import type { PageFilterItem } from "@/components/rplus-ui/PageFilters";

interface ListFiltersParams {
  source: string;
  setSource: (value: string) => void;
  onlySync: boolean;
  setOnlySync: (value: boolean) => void;
  text: (keyset: string, key: string, params?: any) => string;
}

export function buildListFilters({ source, setSource, onlySync, setOnlySync, text }: ListFiltersParams): PageFilterItem[] {
  return [
    {
      id: "source",
      label: text("lists", "filter_source"),
      value: source,
      onChange: setSource,
      options: [
        { value: "all", label: text("lists", "source_all") },
        { value: "system", label: text("lists", "source_system") },
        { value: "manual", label: text("lists", "source_manual") },
        { value: "sync", label: text("lists", "source_sync") },
      ],
    },
    {
      id: "onlySync",
      label: text("lists", "filter_synced_only"),
      checked: onlySync,
      onChange: setOnlySync,
    },
  ];
}