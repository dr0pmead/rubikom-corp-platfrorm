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
  text: (keyset: string, key: string, params?: any) => string;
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
  text,
}: IntegrationFiltersParams): PageFilterItem[] {
  return [
    {
      id: "accessLevel",
      label: text("integrations", "col_access"),
      value: accessLevel,
      onChange: setAccessLevel,
      width: 160,
      options: [
        { value: "all", label: text("common", "all_types") },
        { value: "system", label: text("integrations", "source_system") },
        { value: "limited", label: text("integrations", "source_manual") },
      ],
    },
    {
      id: "status",
      label: text("common", "status"),
      value: status,
      onChange: setStatus,
      width: 140,
      options: [
        { value: "all", label: text("common", "all_statuses") },
        { value: "active", label: text("common", "active") },
        { value: "inactive", label: text("common", "inactive") },
      ],
    },
    {
      id: "hasKey",
      label: text("integrations", "key_label"),
      value: hasKey,
      onChange: setHasKey,
      width: 140,
      options: [
        { value: "all", label: text("common", "all") },
        { value: "yes", label: text("integrations", "key_label") },
        { value: "no", label: text("common", "no_key") },
      ],
    },
    {
      id: "category",
      label: text("integrations", "col_category"),
      value: category,
      onChange: setCategory,
      width: 160,
      options: [
        { value: "all", label: text("common", "all_categories") },
        { value: "partners", label: "Partners" },
        { value: "system", label: "System" },
        { value: "hr", label: "HR" },
        { value: "crm", label: "CRM" },
        { value: "data", label: "Data" },
        { value: "finance", label: "Finance" },
        { value: "security", label: "Security" },
      ],
    },
    {
      id: "onlySync",
      label: text("integrations", "filter_synced_only"),
      checked: onlySync,
      onChange: setOnlySync,
    },
  ];
}
