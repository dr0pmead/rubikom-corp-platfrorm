"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { Download, UploadCloud } from "lucide-react";
import type { HrCustomFieldDefinition } from "@/lib/hr/api";
import { mapSelectOptions, parseHrFieldOptions } from "@/lib/hr/fieldOptions";
import { buildOrgNodeOptions, getOrgNodesCached, resolveMetaListOptions, type SelectOption } from "@/lib/hr/fieldDataSources";
import { Switch } from "@/components/ui/switch";

interface CustomFieldInputProps {
  userId: string;
  field: HrCustomFieldDefinition;
  value: unknown;
  allValues: Record<string, unknown>;
  canEdit: boolean;
  uploading: boolean;
  onChange: (value: unknown) => void;
  onUpload: (file: File | File[]) => void;
  onDownload: (fileId?: string) => void;
}

function formatPhoneInput(raw: string): string {
  const digitsRaw = raw.replace(/\\D/g, "");
  if (digitsRaw.length === 0) {
    return raw.includes("(") ? "+7 (" : "+7";
  }

  let digits = digitsRaw;
  if (digits.startsWith("7")) digits = digits.substring(1);
  if (digits.startsWith("8")) digits = digits.substring(1);
  digits = digits.substring(0, 10);

  let res = "+7 (" + digits.substring(0, 3);
  if (digits.length > 3) res += ") " + digits.substring(3, 6);
  if (digits.length > 6) res += "-" + digits.substring(6, 8);
  if (digits.length > 8) res += "-" + digits.substring(8, 10);
  return res;
}

export function CustomFieldInput({
  userId,
  field,
  value,
  allValues,
  canEdit,
  uploading,
  onChange,
  onUpload,
  onDownload,
}: CustomFieldInputProps) {
  const options = useMemo(() => parseHrFieldOptions(field.optionsJson), [field.optionsJson]);
  const placeholder = options.placeholder || field.placeholder || undefined;
  const maxLength = field.maxLength ?? undefined;
  const minLength = field.minLength ?? undefined;
  const dataSource = options.dataSource;
  const [dynamicOptions, setDynamicOptions] = useState<SelectOption[]>([]);

  const staticOptions = useMemo(() => mapSelectOptions(options), [options]);
  const dataSourceKey = useMemo(() => {
    if (!dataSource) return "";
    return [
      dataSource.type ?? "",
      dataSource.listKey ?? "",
      dataSource.parentFieldKey ?? "",
      dataSource.nodeType ?? "",
      dataSource.valueField ?? "",
      dataSource.labelField ?? "",
    ].join("|");
  }, [
    dataSource?.type,
    dataSource?.listKey,
    dataSource?.parentFieldKey,
    dataSource?.nodeType,
    dataSource?.valueField,
    dataSource?.labelField,
  ]);
  const orgParentValue = useMemo(() => {
    if (dataSource?.type !== "org.nodes") return undefined;
    if (!dataSource.parentFieldKey) return undefined;
    return allValues[dataSource.parentFieldKey];
  }, [dataSource?.type, dataSource?.parentFieldKey, allValues]);

  function updateDynamicOptions(next: SelectOption[]) {
    setDynamicOptions((prev) => {
      if (
        prev.length === next.length &&
        prev.every(
          (item, index) => item.value === next[index]?.value && item.label === next[index]?.label
        )
      ) {
        return prev;
      }
      return next;
    });
  }

  useEffect(() => {
    let cancelled = false;
    if (field.type !== "select") return () => { cancelled = true; };
    if (!dataSource || !dataSource.type) {
      updateDynamicOptions(staticOptions.map((opt) => ({ value: opt.value, label: opt.content })));
      return () => { cancelled = true; };
    }

    if (dataSource.type === "meta.list") {
      resolveMetaListOptions(dataSource).then((items) => {
        if (cancelled) return;
        updateDynamicOptions(items);
      });
      return () => { cancelled = true; };
    }

    if (dataSource.type === "org.nodes") {
      getOrgNodesCached().then((nodes) => {
        if (cancelled) return;
        const valueScope = dataSource.parentFieldKey
          ? { [dataSource.parentFieldKey]: orgParentValue }
          : {};
        updateDynamicOptions(buildOrgNodeOptions(nodes, dataSource, valueScope));
      });
      return () => { cancelled = true; };
    }

    updateDynamicOptions([]);
    return () => { cancelled = true; };
  }, [field.type, dataSourceKey, staticOptions, orgParentValue]);

  if (field.type === "select") {
    const selectOptions = (dynamicOptions.length > 0
      ? dynamicOptions.map((opt) => ({ value: opt.value, content: opt.label }))
      : staticOptions);
    const selected = Array.isArray(value) ? value.map(String) : value ? [String(value)] : [];
    return (
      <Select
        value={selected}
        options={selectOptions}
        onUpdate={(v) => onChange(options.multiple ? v : (v[0] ?? ""))}
        placeholder={placeholder || "Select"}
        width="max"
        size="l"
        view="normal"
        disabled={!canEdit}
        multiple={Boolean(options.multiple)}
      />
    );
  }

  if (field.type === "checkbox") {
    return (
      <div className="flex items-center gap-3 border border-border/40 rounded-lg px-4 py-3">
        <Switch checked={Boolean(value)} onCheckedChange={(checked) => onChange(checked)} disabled={!canEdit} />
        <div className="text-sm text-muted-foreground">Yes / No</div>
      </div>
    );
  }

  if (field.type === "file") {
    const inputId = `custom-file-${userId}-${field.key}`;
    const fileIds = Array.isArray(value)
      ? value.filter((item) => typeof item === "string")
      : typeof value === "string"
        ? [value]
        : [];

    if (options.multiple) {
      return (
        <div className="space-y-3">
          <Button
            view="outlined"
            size="l"
            disabled={!canEdit}
            loading={uploading}
            onClick={() => document.getElementById(inputId)?.click()}
            className="w-full"
          >
            <UploadCloud size={16} />
            <span className="ml-2">Upload files</span>
          </Button>
          {fileIds.length > 0 && (
            <div className="space-y-2">
              {fileIds.map((id) => (
                <div key={id} className="flex items-center justify-between rounded-lg border border-border/40 px-3 py-2">
                  <div className="text-sm text-foreground truncate">{id}</div>
                  <Button view="flat" size="s" onClick={() => onDownload(id)}>
                    <Download size={14} />
                    <span className="ml-1">Download</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
          <input
            id={inputId}
            type="file"
            hidden
            multiple
            onChange={(e) => {
              const files = e.target.files ? Array.from(e.target.files) : [];
              if (files.length > 0) onUpload(files);
            }}
          />
        </div>
      );
    }

    const fileId = fileIds[0] ?? null;
    return (
      <div className="flex items-center gap-3">
        <Button
          view="outlined"
          size="l"
          disabled={!canEdit}
          loading={uploading}
          onClick={() => document.getElementById(inputId)?.click()}
          className="flex-1"
        >
          <UploadCloud size={16} />
          <span className="ml-2">Upload file</span>
        </Button>
        {fileId && (
          <Button view="flat" size="l" onClick={() => onDownload(fileId)}>
            <Download size={16} />
            <span className="ml-2">Download</span>
          </Button>
        )}
        <input
          id={inputId}
          type="file"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
          }}
        />
      </div>
    );
  }

  if (field.type === "date") {
    return (
      <input
        type="date"
        className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm"
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value)}
        disabled={!canEdit}
        placeholder={placeholder}
      />
    );
  }

  return (
    <TextInput
      value={value == null ? "" : String(value)}
      onUpdate={(v) => {
        if (options.mask === "phone.kz") {
          onChange(formatPhoneInput(v));
          return;
        }
        onChange(v);
      }}
      onFocus={() => {
        if (options.mask === "phone.kz") {
          const current = value == null ? "" : String(value);
          if (!current) onChange("+7 (");
        }
      }}
      placeholder={placeholder}
      size="l"
      view="normal"
      type={field.type === "number" ? "number" : "text"}
      disabled={!canEdit}
      controlProps={{
        maxLength,
        minLength,
        pattern: field.pattern ?? undefined,
      }}
    />
  );
}
