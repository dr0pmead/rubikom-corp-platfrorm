"use client";

import React, { useMemo, useState } from "react";
import { Button } from "@gravity-ui/uikit";
import { toast } from "sonner";
import type { HrCustomFieldDefinition } from "@/lib/hr/api";
import { downloadHrFile, fetchHrFileBlob, uploadHrFile, uploadHrProfilePhoto } from "@/lib/hr/api";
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

function splitGroup(raw?: string | null) {
  if (!raw) return { entity: "employee", group: "Основные" };
  if (raw.includes("/")) {
    const [, ...rest] = raw.split("/");
    const group = rest.join("/") || "Основные";
    return { group };
  }
  return { group: raw || "Основные" };
}

function normalizeGroupName(group: string) {
  if (!group) return "Основные";
  if (group.toLowerCase() === "системные") return "Основные";
  return group;
}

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

  const hiddenKeys = useMemo(
    () => new Set(["login", "email", "phone", "password", "firstName", "lastName", "middleName"]),
    []
  );

  const photoField = useMemo(
    () => definitions.find((field) => field.key === "photo"),
    [definitions]
  );
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [photoLoading, setPhotoLoading] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, HrCustomFieldDefinition[]>();
    for (const field of definitions) {
      if (field.key === "photo") continue;
      if (hiddenKeys.has(field.key)) continue;
      const { group } = splitGroup(field.group);
      const label = normalizeGroupName(group);
      const list = map.get(label) ?? [];
      list.push(field);
      map.set(label, list);
    }
    return Array.from(map.entries());
  }, [definitions]);

  function updateValue(key: string, value: unknown) {
    setValues({ ...values, [key]: value });
  }

  function getValue(key: string): unknown {
    return values[key];
  }

  React.useEffect(() => {
    const fileId = typeof values.photo === "string" ? values.photo : null;
    if (!fileId || previewUrls.photo) return;

    const controller = new AbortController();
    setPhotoLoading(true);
    fetchHrFileBlob(userId, fileId, controller.signal)
      .then((res) => {
        if (!res.ok) return;
        if (!res.contentType.startsWith("image/")) return;
        setPreviewUrls((prev) => {
          const next = { ...prev };
          if (next.photo) URL.revokeObjectURL(next.photo);
          next.photo = URL.createObjectURL(res.blob);
          return next;
        });
      })
      .finally(() => setPhotoLoading(false));

    return () => controller.abort();
  }, [userId, values.photo, previewUrls.photo]);

  async function handleFileUpload(fieldKey: string, file: File) {
    setUploadingKey(fieldKey);
    try {
      const res =
        fieldKey === "photo"
          ? await uploadHrProfilePhoto(userId, file)
          : await uploadHrFile(userId, file);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      updateValue(fieldKey, res.file.id);
      if (file.type.startsWith("image/")) {
        setPreviewUrls((prev) => {
          const next = { ...prev };
          if (next[fieldKey]) URL.revokeObjectURL(next[fieldKey]);
          next[fieldKey] = URL.createObjectURL(file);
          return next;
        });
      }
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
    return <div className="py-10 text-sm text-muted-foreground italic">Поля профиля ещё не настроены.</div>;
  }

  return (
    <div className="space-y-10">
      {photoField && (
        <section className="flex items-center justify-between gap-6 rounded-2xl border border-border/40 bg-surface px-6 py-5">
          <div className="flex items-center gap-5">
            <div className="h-20 w-20 rounded-full bg-muted/40 border border-border/50 flex items-center justify-center overflow-hidden">
              {previewUrls.photo ? (
                <img src={previewUrls.photo} alt="Фото" className="h-full w-full object-cover" />
              ) : photoLoading ? (
                <div className="text-[11px] text-muted-foreground text-center px-2">Загрузка...</div>
              ) : typeof values.photo === "string" ? (
                <div className="text-[11px] text-muted-foreground text-center px-2">Файл загружен</div>
              ) : (
                <div className="text-[11px] text-muted-foreground text-center px-2">Фото отсутствует</div>
              )}
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">{photoField.label}</div>
              <div className="text-xs text-muted-foreground mt-1">Персональное фото для карточки сотрудника.</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              view="outlined"
              size="l"
              disabled={!canEdit}
              loading={uploadingKey === "photo"}
              onClick={() => document.getElementById(`custom-file-${userId}-photo`)?.click()}
            >
              Загрузить фото
            </Button>
            {typeof values.photo === "string" && (
              <Button view="flat" size="l" onClick={() => void handleFileDownload("photo")}>
                Скачать
              </Button>
            )}
            <input
              id={`custom-file-${userId}-photo`}
              type="file"
              hidden
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload("photo", file);
              }}
            />
          </div>
        </section>
      )}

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
            Сохранить данные профиля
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


