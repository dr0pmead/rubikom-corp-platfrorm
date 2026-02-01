"use client";

import { MotionDialog, MotionDialogContent, MotionDialogHeader, MotionDialogTitle, MotionDialogDescription } from "@/components/ui/motion-dialog";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/rplus-ui/Button";
import type { EntityFormSchema, EntityFormValues } from "./EntityForm";
import { EntityForm } from "./EntityForm";

interface EntityCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  submitLabel?: string;
  schema: EntityFormSchema;
  onSubmit?: (values: EntityFormValues) => Promise<boolean | void> | boolean | void;
}

function buildEmptyValues(schema: EntityFormSchema): EntityFormValues {
  return schema.fields.reduce<EntityFormValues>((acc, field) => {
    if ("defaultValue" in field && field.defaultValue !== undefined) {
      acc[field.id] = field.defaultValue as string | boolean;
      return acc;
    }
    acc[field.id] = field.type === "toggle" ? false : "";
    return acc;
  }, {});
}

export function EntityCreateDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel = "Создать",
  schema,
  onSubmit,
}: EntityCreateDialogProps) {
  const emptyValues = useMemo(() => buildEmptyValues(schema), [schema]);
  const [values, setValues] = useState<EntityFormValues>(emptyValues);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) setValues(emptyValues);
  }, [open, emptyValues]);

  const handleSubmit = async () => {
    if (!onSubmit) {
      onOpenChange(false);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmit(values);
      if (result === false) return;
      setValues(emptyValues);
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MotionDialog open={open} onOpenChange={onOpenChange}>
      <MotionDialogContent className="max-w-[720px]">
        <MotionDialogHeader>
          <MotionDialogTitle>{title}</MotionDialogTitle>
          {description ? <MotionDialogDescription>{description}</MotionDialogDescription> : null}
        </MotionDialogHeader>

        <div className="px-6 pb-6">
          <EntityForm schema={schema} value={values} onChange={setValues} />
        </div>

        <div className="flex justify-end gap-2 border-t border-border/60 px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Сохранение..." : submitLabel}
          </Button>
        </div>
      </MotionDialogContent>
    </MotionDialog>
  );
}
