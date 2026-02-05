"use client";

import React, { useMemo, useState } from "react";
import { Button } from "@gravity-ui/uikit";
import { toast } from "@/lib/toast";
import type { HrCustomFieldDefinition } from "@/lib/hr/api";
import { downloadHrFile, fetchHrFileBlob, uploadHrFile, uploadHrProfilePhoto } from "@/lib/hr/api";
import { CustomFieldInput } from "@/components/fields/CustomFieldInput";
import { parseHrFieldOptions } from "@/lib/hr/fieldOptions";
import { AlertTriangle } from "lucide-react";

type ValueMap = Record<string, unknown>;

interface FieldProfileSectionProps {
  userId: string;
  definitions: HrCustomFieldDefinition[];
  values: ValueMap;
  setValues: (values: ValueMap) => void;
  canEdit: boolean;
  onSave: (items: { fieldKey: string; value: unknown }[]) => void;
  saveLoading: boolean;
  tabOptions?: { value: string; label: string; order?: number }[];
}

const tabTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

function parseGroupPath(raw?: string | null) {
  if (!raw) return { entity: "employee", tab: "Account" };
  if (raw.includes("/")) {
    const [entity, tab] = raw.split("/");
    return { entity: entity || "employee", tab: tab || "Account" };
  }
  return { entity: "employee", tab: raw || "Account" };
}

export function FieldProfileSection({
  userId,
  definitions,
  values,
  setValues,
  canEdit,
  onSave,
  saveLoading,
  tabOptions = [],
}: FieldProfileSectionProps) {
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [dirtyFields, setDirtyFields] = useState<Set<string>>(new Set());

  const photoField = useMemo(
    () => definitions.find((field) => field.key === "photo"),
    [definitions]
  );
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [photoLoading, setPhotoLoading] = useState(false);

  const { tabsByKey, orderedTabs } = useMemo(() => {
    const tabs = new Map<string, HrCustomFieldDefinition[]>();
    const allowedTabs = new Set(tabOptions.map((tab) => tab.value));
    for (const field of definitions) {
      if (field.key === "photo") continue;
      const options = parseHrFieldOptions(field.optionsJson);
      if (options.showInEdit === false) continue;
      const { tab } = parseGroupPath(field.group);
      if (tabOptions.length > 0 && !allowedTabs.has(tab)) continue;
      const list = tabs.get(tab) ?? [];
      list.push(field);
      tabs.set(tab, list);
    }

    const tabList = tabOptions.length > 0
      ? tabOptions.map((tab) => ({
          tabKey: tab.value,
          tabLabel: tab.label,
          tabOrder: tab.order ?? 0,
        }))
      : Array.from(tabs.entries()).map(([tabKey, fields]) => ({
          tabKey,
          tabLabel: tabKey,
          tabOrder: fields[0]?.order ?? 0,
        }));

    if (tabOptions.length > 0) {
      tabList.sort((a, b) => (a.tabOrder ?? 0) - (b.tabOrder ?? 0));
    }

    return { tabsByKey: tabs, orderedTabs: tabList };
  }, [definitions, tabOptions]);

  const [activeTab, setActiveTab] = useState<string | null>(null);

  React.useEffect(() => {
    if (!activeTab && orderedTabs.length > 0) {
      setActiveTab(orderedTabs[0].tabKey);
    }
  }, [activeTab, orderedTabs]);

  function updateValue(key: string, value: unknown) {
    setValues({ ...values, [key]: value });
    if (!dirtyFields.has(key)) {
      const next = new Set(dirtyFields);
      next.add(key);
      setDirtyFields(next);
    }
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
      .catch((e) => {
        if (e.name !== "AbortError") console.error(e);
      })
      .finally(() => setPhotoLoading(false));

    return () => controller.abort();
  }, [userId, values.photo, previewUrls.photo]);

  async function handleFileUpload(fieldKey: string, file: File | File[]) {
    setUploadingKey(fieldKey);
    try {
      const files = Array.isArray(file) ? file : [file];
      const isPhoto = fieldKey === "photo";
      const uploadedIds: string[] = [];

      for (const item of files) {
        const res = isPhoto
          ? await uploadHrProfilePhoto(userId, item)
          : await uploadHrFile(userId, item);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        uploadedIds.push(res.file.id);

        if (item.type.startsWith("image/")) {
          setPreviewUrls((prev) => {
            const next = { ...prev };
            if (next[fieldKey]) URL.revokeObjectURL(next[fieldKey]);
            next[fieldKey] = URL.createObjectURL(item);
            return next;
          });
        }
      }

      if (isPhoto) {
        updateValue(fieldKey, uploadedIds[0] ?? null);
      } else {
        const existing = Array.isArray(values[fieldKey])
          ? (values[fieldKey] as unknown[])
          : values[fieldKey]
            ? [values[fieldKey]]
            : [];
        updateValue(fieldKey, [...existing, ...uploadedIds]);
      }

      toast.success("File uploaded");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleFileDownload(fieldKey: string, fileId?: string) {
    const resolvedId = fileId ?? getValue(fieldKey);
    if (!resolvedId || typeof resolvedId !== "string") return;
    const res = await downloadHrFile(userId, resolvedId, fieldKey);
    if (!res.ok) toast.error(res.error);
  }

  async function handleSave() {
    if (!canEdit) return;
    if (dirtyFields.size === 0) return;
    const items = Array.from(dirtyFields).map((fieldKey) => ({
      fieldKey,
      value: values[fieldKey],
    }));
    await onSave(items);
    setDirtyFields(new Set());
  }

  if (definitions.length === 0) {
    return <div className="py-10 text-sm text-muted-foreground italic">Profile fields are not configured yet.</div>;
  }

  return (
    <div className="space-y-10">
      {photoField && (
        <section className="flex items-center justify-between gap-6 rounded-2xl border border-border/40 bg-surface px-6 py-5">
          <div className="flex items-center gap-5">
            <div className="h-20 w-20 rounded-full bg-muted/40 border border-border/50 flex items-center justify-center overflow-hidden">
              {previewUrls.photo ? (
                <img src={previewUrls.photo} alt="Photo" className="h-full w-full object-cover" />
              ) : photoLoading ? (
                <div className="text-[11px] text-muted-foreground text-center px-2">Loading...</div>
              ) : typeof values.photo === "string" ? (
                <div className="text-[11px] text-muted-foreground text-center px-2">File uploaded</div>
              ) : (
                <div className="text-[11px] text-muted-foreground text-center px-2">No photo</div>
              )}
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">{photoField.label}</div>
              <div className="text-xs text-muted-foreground mt-1">
                Personal photo for the employee card.
              </div>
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
              Upload photo
            </Button>
            {typeof values.photo === "string" && (
              <Button view="flat" size="l" onClick={() => void handleFileDownload("photo")}>
                Download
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

      {orderedTabs.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {orderedTabs.map((tab) => (
            <Button
              key={tab.tabKey}
              view={activeTab === tab.tabKey ? "action" : "outlined"}
              size="m"
              onClick={() => setActiveTab(tab.tabKey)}
            >
              {tab.tabLabel}
            </Button>
          ))}
        </div>
      )}

      {orderedTabs
        .filter((tab) => (activeTab ? tab.tabKey === activeTab : true))
        .map((tab) => {
          const fields = tabsByKey.get(tab.tabKey) ?? [];
          return (
            <section key={tab.tabKey} className="space-y-6">
              {orderedTabs.length === 1 && <div className={tabTitleClass}>{tab.tabLabel}</div>}
              {fields.length === 0 ? (
                <div className="text-sm text-muted-foreground italic">No fields configured for this tab yet.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {fields.map((field) => {
                    const options = parseHrFieldOptions(field.optionsJson);
                    const value = getValue(field.key);
                    const label = field.required ? `${field.label} *` : field.label;
                    const editable = canEdit && options.readOnlyEdit !== true;

                    return (
                      <FormField key={field.key} label={label} isDirty={dirtyFields.has(field.key)}>
                        <CustomFieldInput
                          userId={userId}
                          field={field}
                          value={value}
                          allValues={values}
                          canEdit={editable}
                          uploading={uploadingKey === field.key}
                          onChange={(v) => updateValue(field.key, v)}
                          onUpload={(file) => void handleFileUpload(field.key, file)}
                          onDownload={(fileId) => void handleFileDownload(field.key, fileId)}
                        />
                      </FormField>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}

      {canEdit && (
        <div className="flex justify-end">
          <Button view="action" size="l" onClick={handleSave} loading={saveLoading} disabled={dirtyFields.size === 0}>
            Save profile data
          </Button>
        </div>
      )}
    </div>
  );
}

function FormField({
  label,
  children,
  isDirty,
}: {
  label: string;
  children: React.ReactNode;
  isDirty?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground/70">
        <span>{label}</span>
        {isDirty && (
          <span className="flex items-center gap-1 text-[11px] text-amber-400">
            <AlertTriangle size={12} />
            Modified
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
