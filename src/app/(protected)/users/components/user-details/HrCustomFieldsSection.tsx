"use client";

import React, { useMemo, useState } from "react";
import { Button } from "@gravity-ui/uikit";
import { toast } from "sonner";
import type { HrCustomFieldDefinition } from "@/lib/hr/api";
import { uploadHrFile, downloadHrFile } from "@/lib/hr/api";
import { CustomFieldInput } from "@/components/hr/custom-fields/CustomFieldInput";

type ValueMap = Record<string, unknown>;

interface HrCustomFieldsSectionProps {
  userId: string;
  definitions: HrCustomFieldDefinition[];
  values: ValueMap;
  setValues: (values: ValueMap) => void;
  canEdit: boolean;
  onSave: () => void;
  saveLoading: boolean;
}

const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

export function HrCustomFieldsSection({
  userId,
  definitions,
  values,
  setValues,
  canEdit,
  onSave,
  saveLoading,
}: HrCustomFieldsSectionProps) {
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, HrCustomFieldDefinition[]>();
    for (const field of definitions) {
      const group = field.group || "Основные";
      const list = map.get(group) ?? [];
      list.push(field);
      map.set(group, list);
    }
    return Array.from(map.entries());
  }, [definitions]);

  function updateValue(key: string, value: unknown) {
    setValues({ ...values, [key]: value });
  }

  function getValue(key: string): unknown {
    return values[key];
  }

  async function handleFileUpload(fieldKey: string, file: File) {
    setUploadingKey(fieldKey);
    try {
      const res = await uploadHrFile(userId, file);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      updateValue(fieldKey, res.file.id);
      toast.success("Файл загружен");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleFileDownload(fieldKey: string) {
    const fileId = getValue(fieldKey);
    if (!fileId || typeof fileId !== "string") return;
    const res = await downloadHrFile(userId, fileId, fieldKey);
    if (!res.ok) toast.error(res.error);
  }

  if (definitions.length === 0) {
    return <div className="py-10 text-sm text-muted-foreground italic">Дополнительные поля не настроены.</div>;
  }

  return (
    <div className="space-y-10">
      {grouped.map(([group, fields]) => (
        <section key={group}>
          <div className={sectionTitleClass}>{group}</div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {fields.map((field) => {
              const value = getValue(field.key);
              const label = field.required ? `${field.label} *` : field.label;

              return (
                <FormField key={field.key} label={label}>
                  <CustomFieldInput
                    userId={userId}
                    field={field}
                    value={value}
                    canEdit={canEdit}
                    uploading={uploadingKey === field.key}
                    onChange={(v) => updateValue(field.key, v)}
                    onUpload={(file) => void handleFileUpload(field.key, file)}
                    onDownload={() => void handleFileDownload(field.key)}
                  />
                </FormField>
              );
            })}
          </div>
        </section>
      ))}

      {canEdit && (
        <div className="flex justify-end">
          <Button view="action" size="l" onClick={onSave} loading={saveLoading}>
            Сохранить дополнительные поля
          </Button>
        </div>
      )}
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-[11px] font-semibold text-foreground/70">{label}</div>
      {children}
    </div>
  );
}


