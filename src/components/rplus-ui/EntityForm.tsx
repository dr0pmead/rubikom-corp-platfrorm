"use client";

import { useMemo, useState } from "react";
import { Select } from "./Select";
import { Input } from "./Input";
import { TextArea } from "./TextArea";
import { Switch } from "@/components/ui/switch";

export interface EntityFormSchema {
  fields: EntityFormField[];
}

export type EntityFormValues = Record<string, string | boolean | null>;

type EntityFormVisibility = {
  visibleWhen?: (values: EntityFormValues) => boolean;
};

export type EntityFormField =
  | (EntityFormVisibility & {
    id: string;
    type: "text" | "textarea";
    label: string;
    placeholder?: string;
    span?: "full" | "half";
    required?: boolean;
    defaultValue?: string;
  })
  | (EntityFormVisibility & {
    id: string;
    type: "select";
    label: string;
    options: { value: string; label: string }[];
    span?: "full" | "half";
    required?: boolean;
    defaultValue?: string;
  })
  | (EntityFormVisibility & {
    id: string;
    type: "toggle";
    label: string;
    description?: string;
    defaultValue?: boolean;
  });

interface EntityFormProps {
  schema: EntityFormSchema;
  value?: EntityFormValues;
  onChange?: (value: EntityFormValues) => void;
}

function buildInitialValues(schema: EntityFormSchema): EntityFormValues {
  return schema.fields.reduce<EntityFormValues>((acc, field) => {
    if ("defaultValue" in field && field.defaultValue !== undefined) {
      acc[field.id] = field.defaultValue as string | boolean;
      return acc;
    }
    acc[field.id] = field.type === "toggle" ? false : "";
    return acc;
  }, {});
}

export function EntityForm({ schema, value, onChange }: EntityFormProps) {
  const initial = useMemo(() => buildInitialValues(schema), [schema]);
  const [internal, setInternal] = useState<EntityFormValues>(initial);
  const values = value ?? internal;

  const update = (fieldId: string, nextValue: string | boolean | null) => {
    const next = { ...values, [fieldId]: nextValue };
    if (!value) setInternal(next);
    onChange?.(next);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schema.fields.map((field) => {
          if (field.visibleWhen && !field.visibleWhen(values)) {
            return null;
          }
          if (field.type === "toggle") {
            return (
              <div key={field.id} className="md:col-span-2 flex items-center justify-between rounded-[8px] bg-[var(--rplus-input-bg-base)] border border-transparent px-4 py-3 min-h-[56px]">
                <div>
                  <div className="text-[13px] font-medium text-foreground">
                    {field.label}
                    {field.required ? <span className="text-danger ml-1">*</span> : null}
                  </div>
                  {field.description ? <div className="text-[12px] text-muted-foreground">{field.description}</div> : null}
                </div>
                <Switch
                  checked={Boolean(values[field.id])}
                  onCheckedChange={(checked) => update(field.id, checked)}
                // Assuming Switch styled via global CSS or component
                />
              </div>
            );
          }

          const spanClass = field.span === "full" ? "md:col-span-2" : "";
          const isRequired = field.required;
          const labelText = isRequired ? `${field.label} *` : field.label;

          // Common props for Input/Select/TextArea
          // Notice we pass label directly to component now, assuming they handle "external label" style

          if (field.type === "select") {
            const current = values[field.id];
            const selected = current ? String(current) : undefined; // Select expects string | undefined, not array

            return (
              <div key={field.id} className={spanClass}>
                <Select
                  label={labelText}
                  size="l"
                  value={selected}
                  onChange={(val) => update(field.id, val)}
                  options={field.options.map((option) => ({ value: option.value, label: option.label }))}
                  width="full" // Ensure it takes full width of grid cell
                />
              </div>
            );
          }

          if (field.type === "textarea") {
            return (
              <div key={field.id} className={spanClass}>
                <TextArea
                  label={labelText}
                  placeholder={field.placeholder}
                  size="l"
                  rows={3}
                  value={String(values[field.id] ?? "")}
                  onUpdate={(next) => update(field.id, next)}
                />
              </div>
            );
          }

          return (
            <div key={field.id} className={spanClass}>
              <Input
                label={labelText}
                placeholder={field.placeholder}
                size="l"
                value={String(values[field.id] ?? "")}
                onUpdate={(next) => update(field.id, next)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
