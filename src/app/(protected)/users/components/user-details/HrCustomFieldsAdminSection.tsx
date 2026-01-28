"use client";

import React, { useMemo, useState } from "react";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { toast } from "sonner";
import type { HrCustomFieldDefinition, HrCustomFieldType } from "@/lib/hr/api";
import { deleteHrCustomField, updateHrCustomField } from "@/lib/hr/api";
import { Switch } from "@/components/ui/switch";

interface HrCustomFieldsAdminSectionProps {
  fields: HrCustomFieldDefinition[];
  entity: string;
  onReload: () => void;
}

const typeOptions = [
  { value: "text", content: "Текст" },
  { value: "number", content: "Число" },
  { value: "date", content: "Дата" },
  { value: "select", content: "Список" },
  { value: "checkbox", content: "Да/Нет" },
  { value: "file", content: "Файл" },
  { value: "textarea", content: "Многострочный текст" },
];

const entityOptions = [
  { value: "employee", content: "Сотрудники" },
  { value: "family", content: "Семья" },
  { value: "documents", content: "Документы" },
  { value: "organization", content: "Организация" },
];

function splitGroup(raw?: string | null) {
  if (!raw) return { entity: "employee", group: "Основные" };
  if (raw.includes("/")) {
    const [entity, ...rest] = raw.split("/");
    const group = rest.join("/") || "Основные";
    return { entity: entity || "employee", group };
  }
  return { entity: "employee", group: raw || "Основные" };
}

function formatGroup(entity: string, group: string) {
  const safeGroup = group.trim() || "Основные";
  return `${entity}/${safeGroup}`;
}

export function HrCustomFieldsAdminSection({ fields, entity, onReload }: HrCustomFieldsAdminSectionProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [editableFields, setEditableFields] = useState<HrCustomFieldDefinition[]>(fields);

  const filtered = useMemo(() => {
    const withEntity = fields.filter((field) => splitGroup(field.group).entity === entity);
    return withEntity.sort((a, b) => {
      const group = splitGroup(a.group).group.localeCompare(splitGroup(b.group).group);
      if (group !== 0) return group;
      if (a.order !== b.order) return a.order - b.order;
      return a.label.localeCompare(b.label);
    });
  }, [fields, entity]);

  React.useEffect(() => {
    setEditableFields(filtered);
  }, [filtered]);

  async function handleSaveEdit(field: HrCustomFieldDefinition) {
    setIsSaving(true);
    try {
      const res = await updateHrCustomField(field.id, {
        label: field.label,
        type: field.type,
        required: field.required,
        group: field.group,
        order: field.order,
        isActive: field.isActive,
        minLength: field.minLength ?? null,
        maxLength: field.maxLength ?? null,
        pattern: field.pattern ?? null,
        placeholder: field.placeholder ?? null,
        optionsJson: field.optionsJson ?? null,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Поле обновлено");
      onReload();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setIsSaving(true);
    try {
      const res = await deleteHrCustomField(id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Поле удалено");
      onReload();
    } finally {
      setIsSaving(false);
    }
  }

  function updateField(fieldId: string, patch: Partial<HrCustomFieldDefinition>) {
    setEditableFields((prev) => prev.map((field) => (field.id === fieldId ? { ...field, ...patch } : field)));
  }

  if (editableFields.length === 0) {
    return <div className="text-sm text-muted-foreground italic">Поля не настроены.</div>;
  }

  return (
    <div className="space-y-4">
      {editableFields.map((field) => {
        const parts = splitGroup(field.group);
        const isLocked = Boolean(field.isSystem);
        return (
          <div key={field.id} className="border border-border/40 rounded-xl p-4 bg-muted/10">
            <div className="flex flex-wrap items-center gap-4">
              <div className="text-sm font-semibold">{field.label}</div>
              <div className="text-xs text-muted-foreground">key: {field.key}</div>
              <div className="text-xs text-muted-foreground">тип: {field.type}</div>
              <div className="text-xs text-muted-foreground">раздел: {parts.group}</div>
              {field.required && <div className="text-xs text-amber-500">обязательное</div>}
              {isLocked && <div className="text-xs text-emerald-400">системное</div>}
              {!field.isActive && <div className="text-xs text-muted-foreground">неактивно</div>}
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <TextInput
                  label="Название"
                  value={field.label}
                  onUpdate={(v) => updateField(field.id, { label: v })}
                  size="l"
                  disabled={isLocked}
                />
                <Select
                  label="Тип"
                  value={[field.type]}
                  onUpdate={(v) => updateField(field.id, { type: (v[0] ?? "text") as HrCustomFieldType })}
                  options={typeOptions}
                  size="l"
                  width="max"
                  disabled={isLocked}
                />
                <Select
                  label="Сущность"
                  value={[parts.entity]}
                  onUpdate={(v) => updateField(field.id, { group: formatGroup(v[0] ?? parts.entity, parts.group) })}
                  options={entityOptions}
                  size="l"
                  width="max"
                  disabled={isLocked}
                />
                <TextInput
                  label="Раздел"
                  value={parts.group}
                  onUpdate={(v) => updateField(field.id, { group: formatGroup(parts.entity, v) })}
                  size="l"
                  disabled={isLocked}
                />
                <TextInput
                  label="Порядок"
                  value={String(field.order)}
                  onUpdate={(v) => updateField(field.id, { order: Number(v || 0) })}
                  size="l"
                  type="number"
                  disabled={isLocked}
                />
                <TextInput
                  label="Макс. длина"
                  value={field.maxLength == null ? "" : String(field.maxLength)}
                  onUpdate={(v) => updateField(field.id, { maxLength: v ? Number(v) : null })}
                  size="l"
                  type="number"
                  disabled={isLocked}
                />
                <TextInput
                  label="Мин. длина"
                  value={field.minLength == null ? "" : String(field.minLength)}
                  onUpdate={(v) => updateField(field.id, { minLength: v ? Number(v) : null })}
                  size="l"
                  type="number"
                  disabled={isLocked}
                />
                <TextInput
                  label="Placeholder"
                  value={field.placeholder ?? ""}
                  onUpdate={(v) => updateField(field.id, { placeholder: v })}
                  size="l"
                  disabled={isLocked}
                />
                <TextInput
                  label="Паттерн"
                  value={field.pattern ?? ""}
                  onUpdate={(v) => updateField(field.id, { pattern: v })}
                  size="l"
                  disabled={isLocked}
                />
                <TextInput
                  label="Options JSON"
                  value={field.optionsJson ?? ""}
                  onUpdate={(v) => updateField(field.id, { optionsJson: v })}
                  size="l"
                  disabled={isLocked}
                />
                <div className="flex items-center gap-3">
                  <Switch
                    checked={field.required}
                    onCheckedChange={(checked) => updateField(field.id, { required: checked })}
                    disabled={isLocked}
                  />
                  <div className="text-sm text-muted-foreground">Обязательное</div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={field.isActive}
                    onCheckedChange={(checked) => updateField(field.id, { isActive: checked })}
                    disabled={isLocked}
                  />
                  <div className="text-sm text-muted-foreground">Активно</div>
                </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button view="outlined" size="m" onClick={() => handleSaveEdit(field)} loading={isSaving}>
                Сохранить
              </Button>
              {!isLocked && (
                <Button view="flat-danger" size="m" onClick={() => handleDelete(field.id)} loading={isSaving}>
                  Удалить
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}


