"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { Icon } from "@gravity-ui/uikit";
import { Plus } from "@gravity-ui/icons";
import { Button } from "@/components/rplus-ui/Button";
import { MetaFieldTemplatesTable, MetaFieldRow } from "@/components/rplus-ui/meta/MetaFieldTemplatesTable";
import { useMetaFieldTemplates, useMetaFieldTypes } from "@/lib/meta/hooks";
import { createMetaField, deleteMetaField, updateMetaField } from "@/lib/meta/api";
import { useAdvancedModeAccess } from "@/lib/meta/advanced";
import { MetaContextPolicies } from "@/lib/meta/context";

const FALLBACK_FIELD_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "text", label: "Текст" },
  { value: "number", label: "Число" },
  { value: "boolean", label: "Да/Нет" },
  { value: "datetime", label: "Дата/Время" },
  { value: "select", label: "Выбор" },
  { value: "reference", label: "Ссылка" },
  { value: "file", label: "Файл" },
  { value: "json", label: "JSON" },
  { value: "system", label: "Системное" },
];

const INTEGRATION_META_ENTITY_KEY = "integration_partner";
const INTEGRATION_META_ENTITY_TITLE = "Интеграции: Партнёры";
const INTEGRATION_META_ENTITY_DESCRIPTION = "Ноукод-поля партнёров интеграций";

export default function IntegrationFieldsPage() {
  const router = useRouter();
  const { entityType, fields, loading, error } = useMetaFieldTemplates(
    INTEGRATION_META_ENTITY_KEY,
    {
      autoCreate: true,
      title: INTEGRATION_META_ENTITY_TITLE,
      description: INTEGRATION_META_ENTITY_DESCRIPTION,
    },
  );
  const { types: metaTypes } = useMetaFieldTypes();
  const contextPolicy = MetaContextPolicies.integrationPartnerFields;
  const { advancedAllowed } = useAdvancedModeAccess({ allowAdvanced: contextPolicy.allowAdvanced });
  const [draft, setDraft] = useState<MetaFieldRow[]>([]);
  const [initialRows, setInitialRows] = useState<MetaFieldRow[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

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

  const defaultUiPresetForType = (type: string) => {
    switch (type) {
      case "boolean":
        return "switch";
      case "file":
        return "file";
      case "reference":
        return "reference";
      case "select":
        return "select";
      case "datetime":
        return "datetime";
      case "system":
        return "system";
      case "json":
        return "json";
      case "number":
        return "number";
      default:
        return "text";
    }
  };

  const buildOptionsJson = (row: MetaFieldRow) => {
    const uiPreset = row.uiPreset ?? defaultUiPresetForType(row.dataType);
    const constraints = row.constraints ?? { required: false };
    const behavior = (() => {
      if (row.dataType === "select") {
        const source = row.behavior?.source ?? { type: "static", options: [] };
        return { ...(row.behavior ?? {}), source };
      }
      return row.behavior ?? undefined;
    })();
    const payload: Record<string, any> = {
      description: row.description || undefined,
      uiPreset,
      behavior,
      constraints,
      advanced: row.isAdvanced || false,
    };

    Object.keys(payload).forEach((key) => {
      if (payload[key] === undefined) delete payload[key];
    });

    if (Object.keys(payload).length === 0) return null;
    return JSON.stringify(payload);
  };

  useEffect(() => {
    if (!fields) return;
    const rows = fields.map((field) => {
      const options = parseOptions(field.optionsJson);

      return {
        id: field.id,
        key: field.key,
        title: field.title,
        description: options.description ?? "",
        dataType: field.dataType,
        uiPreset: options.uiPreset,
        behavior: options.behavior ?? null,
        constraints: options.constraints ?? null,
        isSystem: field.isSystem,
        isAdvanced: options.advanced ?? false,
      } satisfies MetaFieldRow;
    });
    setDraft(rows);
    setInitialRows(rows);
    setDeletedIds([]);
  }, [fields]);

  const typeOptions = useMemo(() => {
    const baseOptions = (!metaTypes || metaTypes.length === 0)
      ? FALLBACK_FIELD_TYPE_OPTIONS
      : metaTypes
        .filter((type) => type.isActive && new Set(FALLBACK_FIELD_TYPE_OPTIONS.map((item) => item.value)).has(type.key))
        .map((type) => ({
          value: type.key,
          label: type.title,
        }));

    const allowedSet = contextPolicy.allowedTypes
      ? new Set(contextPolicy.allowedTypes)
      : null;

    const filteredByContext = allowedSet
      ? baseOptions.filter((option) => allowedSet.has(option.value))
      : baseOptions;

    if (advancedAllowed) return filteredByContext;

    return filteredByContext.filter((option) => option.value !== "system" && option.value !== "json");
  }, [metaTypes, advancedAllowed, contextPolicy.allowedTypes]);



  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(initialRows),
    [draft, initialRows],
  );

  const updateRow = (index: number, patch: Partial<MetaFieldRow>) => {
    setDraft((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const next = { ...row, ...patch };

        if (patch.dataType) {
          const prevDefault = defaultUiPresetForType(row.dataType);
          const nextDefault = defaultUiPresetForType(patch.dataType);
          if (!row.uiPreset || row.uiPreset === prevDefault) {
            next.uiPreset = nextDefault;
          }
        }

        return next;
      }),
    );
  };

  const removeRow = (index: number) => {
    setDraft((prev) => {
      const target = prev[index];
      if (target?.id) {
        setDeletedIds((current) => [...current, target.id]);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const addRow = () => {
    setDraft((prev) => [
      ...prev,
      {
        id: undefined,
        key: "",
        title: "",
        description: "",
        dataType: "text",
        uiPreset: defaultUiPresetForType("text"),
        behavior: null,
        constraints: { required: false },
        isAdvanced: false,
      },
    ]);
  };

  const handleSave = async () => {
    if (!entityType?.id) {
      toast.error("Не удалось определить тип сущности в Meta.");
      return;
    }

    const normalized = draft.map((row) => ({
      ...row,
      id: row.id ?? "",
      title: row.title.trim(),
      key: row.key.trim().toLowerCase(),
      description: row.description?.trim() || "",
    }));

    const invalid = normalized.find((row) => !row.key || !row.title);
    if (invalid) {
      toast.error("Заполните название и ID для всех полей.");
      return;
    }

    const ids = normalized.map((row) => row.key);
    const hasDuplicates = new Set(ids).size !== ids.length;
    if (hasDuplicates) {
      toast.error("ID полей должны быть уникальными.");
      return;
    }

    const createQueue = normalized.filter((row) => !row.id);
    const updateQueue = normalized.filter((row) => row.id);
    const orderByKey = new Map(normalized.map((row, index) => [row.key, index]));

    for (let index = 0; index < createQueue.length; index += 1) {
      const row = createQueue[index];
      const result = await createMetaField({
        entityTypeId: entityType.id,
        key: row.key,
        title: row.title,
        dataType: row.dataType,
        order: orderByKey.get(row.key) ?? index,
        isRequired: false,
        isActive: true,
        optionsJson: buildOptionsJson(row),
      });

      if (!result.ok) {
        toast.error(`Не удалось создать поле ${row.title}`);
        return;
      }
    }

    for (let index = 0; index < updateQueue.length; index += 1) {
      const row = updateQueue[index];
      const result = await updateMetaField(row.id, {
        key: row.key,
        title: row.title,
        dataType: row.dataType,
        order: orderByKey.get(row.key) ?? index,
        isActive: true,
        optionsJson: buildOptionsJson(row),
      });

      if (!result.ok) {
        toast.error(`Не удалось обновить поле ${row.title}`);
        return;
      }
    }

    for (const id of deletedIds) {
      const result = await deleteMetaField(id);
      if (!result.ok) {
        toast.error("Не удалось удалить поле.");
        return;
      }
    }

    setDeletedIds([]);
    toast.success("Шаблоны полей сохранены");
  };

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageDetail
        title="Настройка полей"
        isLoading={loading}
        onBack={() => router.back()}
        breadcrumbs={[
          { text: "Администрирование", action: () => router.push("/admin") },
          { text: "Интеграции", action: () => router.push("/admin/integrations") },
          { text: "Поля", current: true },
        ]}
        variant="transparent"
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="l"
              view="normal"
              className="gap-2"
              onClick={addRow}
            >
              <Icon data={Plus} size={16} />
              Добавить поле
            </Button>
            <div className="w-px h-6 bg-border/50 mx-2" />
            <Button
              size="l"
              view="action"
              onClick={handleSave}
              disabled={loading || Boolean(error) || !isDirty}
            >
              Сохранить
            </Button>
          </div>
        }
      >
        <div className="flex-1 min-h-0">
          <MetaFieldTemplatesTable
            rows={draft}
            onRowChange={updateRow}
            onRowRemove={removeRow}
            typeOptions={typeOptions}
          />
        </div>
      </PageDetail>
    </AccessGate>
  );
}
