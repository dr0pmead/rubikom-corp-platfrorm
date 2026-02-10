"use client";

import { Select } from "@/components/rplus-ui/Select";
import { Input } from "@/components/rplus-ui/Input";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { cn } from "@/lib/utils";

export type FilterSelectItem = {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  width?: number;
  minWidth?: number;
  className?: string;
};

export type FilterToggleItem = {
  id: string;
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
};

export type PageFilterItem = FilterSelectItem | FilterToggleItem;

interface PageFiltersProps {
  className?: string;
  search?: {
    value: string;
    placeholder?: string;
    onChange: (value: string) => void;
    size?: "s" | "m" | "l" | "xl";
    leadingIcon?: any;
    clearable?: boolean;
    className?: string;
  };
  filters: PageFilterItem[];
}

function isSelect(item: PageFilterItem): item is FilterSelectItem {
  return (item as FilterSelectItem).options !== undefined;
}

export function PageFilters({ className, search, filters }: PageFiltersProps) {
  return (
    <div className={cn("flex flex-wrap items-end gap-3", className)}>
      {search ? (
        <Input
          value={search.value}
          placeholder={search.placeholder ?? "Поиск"}
          onUpdate={search.onChange}
          size={search.size ?? "l"}
          leadingIcon={search.leadingIcon}
          clearable={search.clearable}
          className={search.className ?? "w-[320px]"}
        />
      ) : null}

      {filters.map((filter) => {
        if (isSelect(filter)) {
          const style = filter.width || filter.minWidth
            ? {
              width: filter.width ?? 220,
              minWidth: filter.minWidth,
            }
            : undefined;
          return (
            <div key={filter.id} style={style}>
              <Select
                label={filter.label}
                size="l"
                value={filter.value}
                options={filter.options.map((option) => ({ value: option.value, label: option.label }))}
                onChange={(value) => filter.onChange(value)}
                className={cn("w-full", filter.className)}
              />
            </div>
          );
        }

        return (
          <SwitchCard
            key={filter.id}
            label={filter.label}
            checked={filter.checked}
            onCheckedChange={filter.onChange}
          />
        );
      })}
    </div>
  );
}
