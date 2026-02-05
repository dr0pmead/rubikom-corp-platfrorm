"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { toast } from "@/lib/toast";
import type { HrCustomFieldDefinition, HrCustomFieldType } from "@/lib/hr/api";
import { deleteHrCustomField, updateHrCustomField } from "@/lib/hr/api";
import { Switch } from "@/components/ui/switch";
import { getMetaListByKey, listMetaListItems } from "@/lib/meta/api";

interface HrCustomFieldsAdminSectionProps {
  fields: HrCustomFieldDefinition[];
  entity: string;
  onReload: () => void;
}

const typeOptions = [
  { value: "text", content: "Text" },
  { value: "number", content: "Number" },
  { value: "date", content: "Date" },
  { value: "select", content: "List" },
  { value: "checkbox", content: "Yes/No" },
  { value: "file", content: "File" },
  { value: "textarea", content: "Multiline text" },
];

function splitGroup(raw?: string | null) {
  if (!raw) return { entity: "employee", tab: "Account" };
  if (raw.includes("/")) {
    const [entity, tab] = raw.split("/");
    return { entity: entity || "employee", tab: tab || "Account" };
  }
  return { entity: "employee", tab: raw || "Account" };
}

function formatGroup(tab: string) {
  const safeTab = tab.trim() || "Account";
  return `employee/${safeTab}`;
}

export function HrCustomFieldsAdminSection({ fields, entity, onReload }: HrCustomFieldsAdminSectionProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [editableFields, setEditableFields] = useState<HrCustomFieldDefinition[]>(fields);
  const [tabOptions, setTabOptions] = useState<{ value: string; content: string }[]>([]);

  useEffect(() => {
    const loadTabs = async () => {
      const tabList = await getMetaListByKey("profile_tabs");
      if (!tabList) {
        setTabOptions([{ value: "Account", content: "Account" }]);
        return;
      }
      const items = await listMetaListItems(tabList.id);
      const opts = items
        .filter((item) => item.isActive !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((item) => ({ value: item.code || item.title, content: item.title }));
      setTabOptions(opts.length ? opts : [{ value: "Account", content: "Account" }]);
    };
    loadTabs().catch(() => setTabOptions([{ value: "Account", content: "Account" }]));
  }, []);

  const filtered = useMemo(() => {
    const withEntity = fields.filter((field) => splitGroup(field.group).entity === entity);
    return withEntity.sort((a, b) => {
      const aParts = splitGroup(a.group);
      const bParts = splitGroup(b.group);
      const tabCompare = aParts.tab.localeCompare(bParts.tab);
      if (tabCompare !== 0) return tabCompare;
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
    return <div className="text-sm text-muted-foreground italic">No fields configured.</div>;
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
              <div className="text-xs text-muted-foreground">type: {field.type}</div>
              <div className="text-xs text-muted-foreground">tab: {parts.tab}</div>
              {field.required && <div className="text-xs text-amber-500">required</div>}
              {isLocked ? (
                <div className="text-xs text-emerald-400">system</div>
              ) : (
                <div className="text-xs text-muted-foreground">user</div>
              )}
              {!field.isActive && <div className="text-xs text-muted-foreground">inactive</div>}
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <TextInput
                  label="Label"
                  value={field.label}
                  onUpdate={(v) => updateField(field.id, { label: v })}
                  size="l"
                  disabled={isLocked}
                />
                <Select
                  label="Type"
                  value={[field.type]}
                  onUpdate={(v) => updateField(field.id, { type: (v[0] ?? "text") as HrCustomFieldType })}
                  options={typeOptions}
                  size="l"
                  width="max"
                  disabled={isLocked}
                />
                <Select
                  label="Tab"
                  value={[parts.tab]}
                  onUpdate={(v) => updateField(field.id, { group: formatGroup(v[0] ?? parts.tab) })}
                  options={tabOptions}
                  size="l"
                  width="max"
                  disabled={isLocked}
                />
                <TextInput
                  label="Sort order"
                  value={String(field.order)}
                  onUpdate={(v) => updateField(field.id, { order: Number(v || 0) })}
                  size="l"
                  type="number"
                  disabled={isLocked}
                />
                <TextInput
                  label="Max length"
                  value={field.maxLength == null ? "" : String(field.maxLength)}
                  onUpdate={(v) => updateField(field.id, { maxLength: v ? Number(v) : null })}
                  size="l"
                  type="number"
                  disabled={isLocked}
                />
                <TextInput
                  label="Min length"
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
                  label="Pattern"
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
                  <div className="text-sm text-muted-foreground">Required</div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={field.isActive}
                    onCheckedChange={(checked) => updateField(field.id, { isActive: checked })}
                    disabled={isLocked}
                  />
                  <div className="text-sm text-muted-foreground">Active</div>
                </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button view="outlined" size="m" onClick={() => handleSaveEdit(field)} loading={isSaving}>
                Save
              </Button>
              {!isLocked && (
                <Button view="flat-danger" size="m" onClick={() => handleDelete(field.id)} loading={isSaving}>
                  Delete
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}


