"use client";

import React from "react";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { Download, UploadCloud } from "lucide-react";
import type { HrCustomFieldDefinition } from "@/lib/hr/api";
import { Switch } from "@/components/ui/switch";

interface CustomFieldInputProps {
  userId: string;
  field: HrCustomFieldDefinition;
  value: unknown;
  canEdit: boolean;
  uploading: boolean;
  onChange: (value: unknown) => void;
  onUpload: (file: File) => void;
  onDownload: () => void;
}

const PLACEHOLDER_BY_KEY: Record<string, string> = {
  iin: "12 цифр",
  birthDate: "YYYY-MM-DD",
  hireDate: "YYYY-MM-DD",
  organization: "Организация",
  division: "Подразделение",
  department: "Отдел",
  position: "Должность",
  workEmail: "work@company.com",
  workPhone: "+7 (___) ___-__-__",
};

export function CustomFieldInput({
  userId,
  field,
  value,
  canEdit,
  uploading,
  onChange,
  onUpload,
  onDownload,
}: CustomFieldInputProps) {
  const placeholder = field.placeholder || PLACEHOLDER_BY_KEY[field.key];
  const maxLength = field.maxLength ?? undefined;
  const minLength = field.minLength ?? undefined;

  if (field.type === "select") {
    const options = parseOptions(field);
    return (
      <Select
        value={value ? [String(value)] : []}
        options={options}
        onUpdate={(v) => onChange(v[0] ?? "")}
        placeholder={placeholder || "Выберите"}
        width="max"
        size="l"
        view="normal"
        disabled={!canEdit}
      />
    );
  }

  if (field.type === "checkbox") {
    return (
      <div className="flex items-center gap-3 border border-border/40 rounded-lg px-4 py-3">
        <Switch checked={Boolean(value)} onCheckedChange={(checked) => onChange(checked)} disabled={!canEdit} />
        <div className="text-sm text-muted-foreground">Да / Нет</div>
      </div>
    );
  }

  if (field.type === "file") {
    const fileId = typeof value === "string" ? value : null;
    const inputId = `custom-file-${userId}-${field.key}`;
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
          <span className="ml-2">Загрузить файл</span>
        </Button>
        {fileId && (
          <Button view="flat" size="l" onClick={onDownload}>
            <Download size={16} />
            <span className="ml-2">Скачать</span>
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

  return (
    <TextInput
      value={value == null ? "" : String(value)}
      onUpdate={(v) => onChange(v)}
      placeholder={placeholder}
      size="l"
      view="normal"
      type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
      disabled={!canEdit}
      controlProps={{
        maxLength,
        minLength,
        pattern: field.pattern ?? undefined,
      }}
    />
  );
}

function parseOptions(field: HrCustomFieldDefinition) {
  if (!field.optionsJson) return [];
  try {
    const parsed = JSON.parse(field.optionsJson);
    if (Array.isArray(parsed)) {
      return parsed.map((opt) => {
        if (typeof opt === "string") return { value: opt, content: opt };
        if (opt && typeof opt === "object") {
          const value = String((opt as any).value ?? (opt as any).id ?? "");
          const content = String((opt as any).content ?? (opt as any).label ?? value);
          return { value, content };
        }
        return { value: String(opt), content: String(opt) };
      });
    }
  } catch {
    return [];
  }
  return [];
}


