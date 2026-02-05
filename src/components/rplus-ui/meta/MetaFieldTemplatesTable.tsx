"use client";

import { useMemo } from "react";
import { Icon, Switch } from "@gravity-ui/uikit";
import { Plus, TrashBin } from "@gravity-ui/icons";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { cn } from "@/lib/utils";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { RegistryColumn, RegistryRowModel, RegistryCell } from "@/components/rplus-ui/registry/types";
import { EmptyState } from "@/components/rplus-ui/EmptyState";

export interface MetaFieldRow {
  id?: string;
  key: string;
  title: string;
  description?: string;
  dataType: string;
  uiPreset?: string;
  behavior?: Record<string, any> | null;
  constraints?: Record<string, any> | null;
  isSystem?: boolean;
  isAdvanced?: boolean;
  showInProfile?: boolean;
}

interface MetaFieldTemplatesTableProps {
  rows: MetaFieldRow[];
  onRowChange: (index: number, patch: Partial<MetaFieldRow>) => void;
  onRowRemove: (index: number) => void;
  typeOptions: { value: string; label: string }[];
  className?: string;
}

export function MetaFieldTemplatesTable({
  rows,
  onRowChange,
  onRowRemove,
  typeOptions,
  className,
}: MetaFieldTemplatesTableProps) {

  const registryRows: RegistryRowModel[] = useMemo(() => {
    return rows.map((row, index) => {
      const isSystem = row.isSystem;
      const isSaved = Boolean(row.id);

      // Editable only if NOT System AND NOT Saved (i.e. New Draft)
      const isEditable = !isSystem && !isSaved;

      const cells: RegistryCell[] = [
        {
          type: "custom",
          content: isEditable ? (
            <Input
              value={row.title}
              onUpdate={(value) => onRowChange(index, { title: value })}
              size="m"
              placeholder="Название поля"
            />
          ) : (
            <div className="text-[13px] text-foreground/80 py-2 px-1 truncate font-medium" title={row.title}>
              {row.title}
            </div>
          )
        },
        {
          type: "custom",
          content: isEditable ? (
            <Input
              value={row.key}
              onUpdate={(value) => onRowChange(index, { key: value })}
              size="m"
              placeholder="field_id"
            />
          ) : (
            <div className="text-[13px] text-muted-foreground/80 py-2 px-1 truncate font-mono" title={row.key}>
              {row.key}
            </div>
          )
        },
        {
          type: "custom",
          content: isEditable ? (
            <Input
              value={row.description ?? ""}
              onUpdate={(value) => onRowChange(index, { description: value })}
              size="m"
              placeholder="Описание"
            />
          ) : (
            <div className="text-[13px] text-muted-foreground py-2 px-1 truncate" title={row.description}>
              {row.description || "—"}
            </div>
          )
        },
        {
          type: "custom",
          content: isEditable ? (
            <Select
              value={row.dataType}
              onChange={(value) => onRowChange(index, { dataType: value })}
              options={typeOptions}
              size="m"
            />
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded-md w-fit">
              <span className="capitalize">{row.dataType}</span>
            </div>
          )
        },
        // Show in Profile Toggle
        {
          type: "custom",
          align: "center",
          content: isEditable ? (
            <div className="flex justify-center">
              <Switch
                checked={row.showInProfile ?? true} // Default true
                onUpdate={(val) => onRowChange(index, { showInProfile: val })}
                title="Показывать в профиле"
              />
            </div>
          ) : (
            <div className="flex justify-center">
              {(row.showInProfile ?? true) && (
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500" title="В профиле" />
              )}
            </div>
          )
        },
        // Advanced Toggle
        {
          type: "custom",
          align: "center",
          content: isEditable ? (
            <div className="flex justify-center">
              <Switch
                checked={row.isAdvanced ?? false}
                onUpdate={(val) => onRowChange(index, { isAdvanced: val })}
                title="Advanced Mode Only"
              />
            </div>
          ) : (
            <div className="flex justify-center">
              {row.isAdvanced && (
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500" title="Advanced Field" />
              )}
            </div>
          )
        },
        {
          type: "custom",
          align: "center",
          content: isEditable ? (
            <div className="flex justify-center">
              <Switch
                checked={row.constraints?.required ?? false}
                onUpdate={(val) => onRowChange(index, { constraints: { ...row.constraints, required: val } })}
              />
            </div>
          ) : (
            <div className="flex justify-center">
              {row.constraints?.required && (
                <div className="w-1.5 h-1.5 rounded-full bg-red-500" title="Обязательное поле" />
              )}
            </div>
          )
        },
        {
          type: "custom",
          align: "center",
          content: (
            <div className="flex justify-center">
              {!isSystem && (
                <button
                  className="p-2 text-muted-foreground hover:text-red-500 transition-colors"
                  onClick={() => onRowRemove(index)}
                  title="Удалить поле"
                >
                  <Icon data={TrashBin} size={16} />
                </button>
              )}
            </div>
          )
        }
      ];

      return {
        id: row.id ?? `draft-${index}`,
        cells
      };
    });
  }, [rows, onRowChange, onRowRemove, typeOptions]);

  const columns: RegistryColumn[] = [
    { id: "title", label: "Название", width: "2fr" },
    { id: "key", label: "ID", width: "2fr" },
    { id: "description", label: "Описание", width: "3fr" },
    { id: "type", label: "Тип", width: "1.2fr" },
    { id: "profile", label: "В профиле", width: "80px", align: "center" },
    { id: "advanced", label: "Adv.", width: "50px", align: "center" },
    { id: "required", label: "Обяз.", width: "60px", align: "center" },
    { id: "actions", label: "", width: "48px", align: "center" }
  ];

  return (
    <div className={cn("h-full", className)}>
      <RegistryTable
        columns={columns}
        rows={registryRows}
        className="h-full border-0 rounded-none sm:border sm:rounded-lg"
        emptyState={
          <EmptyState
            title="Нет шаблонов"
            description="Добавьте поля вверху страницы."
            icon={Plus}
          />
        }
      />
    </div>
  );
}
