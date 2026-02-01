"use client";

import { useMemo } from "react";
import { Icon, Switch } from "@gravity-ui/uikit";
import { TrashBin, SquareDashed, CircleQuestion, Heading, LayoutList, Picture as ImageIcon, Globe, Smartphone } from "@gravity-ui/icons";
import { Input } from "@/components/rplus-ui/Input";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { RegistryColumn, RegistryRowModel, RegistryCell } from "@/components/rplus-ui/registry/types";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { cn } from "@/lib/utils";

export interface MetadataEditorProps {
  metadata: Record<string, any>;
  templates: MetadataTemplateField[];
  onChange: (meta: Record<string, any>) => void;
  readOnly?: boolean;
  advancedAllowed?: boolean;
}

export interface MetadataTemplateField {
  id: string; // key
  key: string;
  title: string;
  description?: string;
  dataType: string;
  optionsJson?: string | null;
  uiPreset?: string | null;
  behavior?: Record<string, any> | null;
  constraints?: Record<string, any> | null;
  isSystem?: boolean;
}

function defaultValueForType(type: string) {
  switch (type) {
    case "number": return 0;
    case "boolean": return false;
    case "image": return { url: "" };
    case "gallery":
    case "tags": return [];
    case "address": return { text: "", lat: null, lng: null };
    case "contacts": return { phone: "", email: "", website: "" };
    case "json": return {};
    case "textarea":
    case "text":
    default: return "";
  }
}

// Icon helper
const getTypeIcon = (type: string) => {
  switch (type) {
    case "text": return Heading;
    case "number": return Heading; // Or a specific number icon if available
    case "boolean": return SquareDashed;
    case "image": return ImageIcon;
    case "file": return ImageIcon;
    case "datetime": return CircleQuestion; // Or Calendar/Clock
    case "address": return Globe;
    case "contacts": return Smartphone;
    case "select": return LayoutList;
    case "reference": return Globe;
    case "tags": return LayoutList;
    case "gallery": return ImageIcon;
    default: return CircleQuestion;
  }
};

// --- Columns Definition ---
const columns: RegistryColumn[] = [
  { id: "field", label: "Поле", width: "1.5fr" }, // Reduced from fixed 280px to relative
  { id: "type", label: "Тип", width: "100px" },
  { id: "value", label: "Значение", width: "2.5fr" }, // Increased weight
  { id: "actions", label: "", width: "48px", align: "right" }
];

// --- Field Renderers Map ---
// Declarative UI map: key = uiPreset (or type fallback)
const META_FIELD_RENDERERS: Record<string, (props: { value: any; onChange: (v: any) => void; disabled: boolean; className?: string }) => React.ReactNode> = {
  text: ({ value, onChange, disabled, className }) => (
    <div className="w-full min-h-[32px] flex items-center" onClick={(e) => e.stopPropagation()}>
      <Input value={value ?? ""} onUpdate={onChange} size="s" className={cn(className, "w-full")} disabled={disabled} placeholder="Введите значение" />
    </div>
  ),
  textarea: ({ value, onChange, disabled, className }) => (
    <div className="w-full min-h-[32px]" onClick={(e) => e.stopPropagation()}>
      <TextArea value={String(value ?? "")} onUpdate={onChange} minRows={1} maxRows={4} className={cn(className, "w-full")} disabled={disabled} placeholder="Введите текст" />
    </div>
  ),
  number: ({ value, onChange, disabled, className }) => (
    <div className="w-full min-h-[32px] flex items-center" onClick={(e) => e.stopPropagation()}>
      <Input type="number" value={value ?? 0} onUpdate={(v) => onChange(Number(v))} size="s" className={cn(className, "w-full")} disabled={disabled} placeholder="0" />
    </div>
  ),
  boolean: ({ value, onChange, disabled }) => (
    <div className="min-h-[32px] flex items-center" onClick={(e) => e.stopPropagation()}>
      <Switch checked={Boolean(value)} onUpdate={onChange} disabled={disabled} />
    </div>
  ),
  image: ({ value, onChange, disabled, className }) => (
    <div className="w-full min-h-[32px] flex items-center" onClick={(e) => e.stopPropagation()}>
      <Input value={value?.url ?? ""} onUpdate={(v) => onChange({ ...value, url: v })} size="s" className={cn(className, "w-full")} placeholder="https://" disabled={disabled} />
    </div>
  ),
  file: ({ value, onChange, disabled, className }) => (
    <div className="w-full min-h-[32px] flex items-center" onClick={(e) => e.stopPropagation()}>
      <Input value={value?.url ?? ""} onUpdate={(v) => onChange({ ...value, url: v })} size="s" className={cn(className, "w-full")} placeholder="https://" disabled={disabled} />
    </div>
  ),
  address: ({ value, onChange, disabled }) => (
    <div className="flex gap-2 w-full min-h-[32px] items-center" onClick={(e) => e.stopPropagation()}>
      <Input value={value?.text ?? ""} onUpdate={(v) => onChange({ ...(value ?? {}), text: v })} size="s" className="flex-1" placeholder="Адрес" disabled={disabled} />
      <Input type="number" value={value?.lat ?? ""} onUpdate={(v) => onChange({ ...(value ?? {}), lat: v === "" ? null : Number(v) })} size="s" className="w-20" placeholder="Шир." disabled={disabled} />
      <Input type="number" value={value?.lng ?? ""} onUpdate={(v) => onChange({ ...(value ?? {}), lng: v === "" ? null : Number(v) })} size="s" className="w-20" placeholder="Долг." disabled={disabled} />
    </div>
  ),
  contacts: ({ value, onChange, disabled }) => (
    <div className="flex flex-col gap-1 w-full" onClick={(e) => e.stopPropagation()}>
      <Input value={value?.phone ?? ""} onUpdate={(v) => onChange({ ...(value ?? {}), phone: v })} size="s" placeholder="Телефон" disabled={disabled} />
      <Input value={value?.email ?? ""} onUpdate={(v) => onChange({ ...(value ?? {}), email: v })} size="s" placeholder="Email" disabled={disabled} />
    </div>
  ),
  datetime: ({ value, onChange, disabled, className }) => (
    <div className="w-full min-h-[32px] flex items-center" onClick={(e) => e.stopPropagation()}>
      <Input value={value ?? ""} onUpdate={onChange} size="s" className={cn(className, "w-full")} disabled={disabled} />
    </div>
  ),
  // Default fallback for json/tags/system/unknown
  default: ({ value, onChange, disabled, className }) => (
    <div className="w-full min-h-[32px]" onClick={(e) => e.stopPropagation()}>
      <TextArea
        value={typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? "")}
        onUpdate={(v) => {
          try { onChange(JSON.parse(v)); } catch { onChange(v); }
        }}
        minRows={1} maxRows={4} className={cn(className, "font-mono text-xs w-full")} disabled={disabled}
      />
    </div>
  )
};

// Aliases
META_FIELD_RENDERERS.date = META_FIELD_RENDERERS.datetime;
META_FIELD_RENDERERS.time = META_FIELD_RENDERERS.datetime;
META_FIELD_RENDERERS.select = META_FIELD_RENDERERS.text; // Start simple, can be enhanced to Select later
META_FIELD_RENDERERS.reference = META_FIELD_RENDERERS.text;
META_FIELD_RENDERERS.json = META_FIELD_RENDERERS.default;
META_FIELD_RENDERERS.tags = META_FIELD_RENDERERS.default;
META_FIELD_RENDERERS.gallery = META_FIELD_RENDERERS.default;
META_FIELD_RENDERERS.system = META_FIELD_RENDERERS.default;

export function MetadataEditor({
  metadata,
  templates,
  onChange,
  readOnly,
  advancedAllowed = false,
}: MetadataEditorProps) {

  // --- Actions ---
  const updateMetadata = (next: Record<string, any>) => {
    onChange(next);
  };
  const setKeyValue = (key: string, value: any) => {
    updateMetadata({ ...(metadata || {}), [key]: value });
  };
  const removeKey = (key: string) => {
    const next = { ...(metadata || {}) };
    delete next[key];
    updateMetadata(next);
  };

  const metadataKeys = useMemo(() => Object.keys(metadata || {}), [metadata]);

  const parseOptions = (optionsJson?: string | null) => {
    if (!optionsJson) return {};
    try {
      return JSON.parse(optionsJson) as {
        description?: string;
        uiPreset?: string;
        behavior?: Record<string, any>;
        constraints?: Record<string, any>;
        advanced?: boolean;
      };
    } catch {
      return {};
    }
  };

  // --- Row Data Construction ---
  const registryRows: RegistryRowModel[] = useMemo(() => {
    const builtRows: RegistryRowModel[] = [];
    const usedKeys = new Set<string>();

    (metadataKeys || []).forEach(k => {
      const t = templates.find(temp => temp.key === k);
      const options = parseOptions(t?.optionsJson);
      const preset = options.uiPreset ?? t?.dataType ?? "text";

      const isAdvanced = Boolean(options?.advanced);
      const row = t ? {
        id: k,
        key: k,
        title: t.title,
        description: options?.description ?? "",
        type: t.dataType,
        uiPreset: preset,
        behavior: options?.behavior ?? null,
        constraints: options?.constraints ?? null,
        value: metadata[k],
        isSystem: Boolean(t.isSystem),
        isAdvanced,
      } : {
        id: k,
        key: k,
        title: k,
        description: "Пользовательское поле",
        type: "json",
        uiPreset: "json",
        constraints: null,
        value: metadata[k],
        isSystem: false,
        isAdvanced: false,
      };

      usedKeys.add(k);

      const isDisabled = readOnly || row.isSystem || (!advancedAllowed && row.isAdvanced);

      // Build Cells
      const cells: RegistryCell[] = [
        // 1. Field Info
        {
          type: "custom",
          content: (
            <div className="flex flex-col justify-center h-full">
              <div className="font-medium text-[13px] flex items-center gap-0.5">
                {row.title}
                {row.constraints?.required && <span className="text-red-500 font-bold">*</span>}
              </div>
              <div className="text-[12px] text-muted-foreground truncate" title={row.description || `key: ${row.key}`}>
                {row.description || `key: ${row.key}`}
              </div>
            </div>
          )
        },
        // 2. Type Badges
        {
          type: "custom",
          content: (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded-md w-fit">
              <span className="capitalize">{row.uiPreset ?? row.type}</span>
            </div>
          )
        },
        // 3. Value Input
        {
          type: "custom",
          content: (() => {
            const type = (row.uiPreset || row.type || "text").toLowerCase();
            const value = row.value;

            // System fields display as plain text
            if (row.isSystem) {
              const displayValue = (() => {
                if (type === "boolean") return value ? "Да" : "Нет";
                if (typeof value === "object") return JSON.stringify(value);
                return String(value ?? "—");
              })();
              return (
                <div className="text-[13px] text-foreground/80 py-1.5 px-1 truncate max-w-lg" title={typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}>
                  {displayValue}
                </div>
              );
            }

            const registry = META_FIELD_RENDERERS;
            const renderer = registry[type] || registry["text"] || registry["default"];

            return renderer({
              value,
              onChange: (v) => setKeyValue(row.key, v),
              disabled: isDisabled,
              className: "w-full"
            });
          })()
        },
        // 4. Actions
        {
          type: "custom",
          align: "right",
          content: !isDisabled && (
            <button
              onClick={() => removeKey(row.key)}
              className="p-1.5 text-muted-foreground/50 hover:text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
              title="Удалить поле"
            >
              <Icon data={TrashBin} size={16} />
            </button>
          )
        }
      ];

      builtRows.push({
        id: k,
        cells,
      });
    });

    return builtRows;
  }, [metadata, templates, metadataKeys, readOnly]);




  return (
    <div className="flex-1 min-h-0 h-full">
      <RegistryTable
        columns={columns}
        rows={registryRows}
        className="h-full bg-transparent border-0 shadow-none rounded-none"
        emptyState={
          <EmptyState
            title="Нет метаданных"
            description="Добавьте поля из шаблонов для настройки."
            icon={LayoutList}
            action={
              <div className="mt-4">
                <div className="text-sm text-muted-foreground">
                  Нажмите "Добавить поле" вверху страницы
                </div>
              </div>
            }
          />
        }
      />
    </div>
  );
}
