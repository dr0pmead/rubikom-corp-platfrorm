import type { ListSource } from "./list.types";

export const SOURCE_LABELS: Record<ListSource, string> = {
  system: "System",
  manual: "Manual",
  sync: "Sync",
};

export const SOURCE_OPTIONS: { value: ListSource | "all"; label: string }[] = [
  { value: "all", label: "All sources" },
  { value: "system", label: "System" },
  { value: "manual", label: "Manual" },
  { value: "sync", label: "Sync" },
];
