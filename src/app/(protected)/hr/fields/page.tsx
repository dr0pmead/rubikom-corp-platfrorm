"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { toast } from "sonner";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { useAuthStore } from "@/lib/auth/store";
import { usePermission } from "@/hooks/usePermission";
import {
  createHrCustomField,
  getHrCustomFieldDefinitions,
  type HrCustomFieldDefinition,
  type HrCustomFieldDefinitionInput,
  type HrCustomFieldType,
} from "@/lib/hr/api";
import { HrCustomFieldsAdminSection } from "@/app/(protected)/users/components/user-details/HrCustomFieldsAdminSection";
import {
  MotionDialog,
  MotionDialogContent,
  MotionDialogDescription,
  MotionDialogHeader,
  MotionDialogTitle,
} from "@/components/ui/motion-dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";

const entityOptions = [
  { value: "employee", label: "Сотрудники" },
  { value: "family", label: "Семья" },
  { value: "documents", label: "Документы" },
  { value: "organization", label: "Организация" },
];

const typeOptions = [
  { value: "text", content: "Текст" },
  { value: "number", content: "Число" },
  { value: "date", content: "Дата" },
  { value: "select", content: "Список" },
  { value: "checkbox", content: "Да/Нет" },
  { value: "file", content: "Файл" },
  { value: "textarea", content: "Многострочный текст" },
];

function formatGroup(entity: string, group: string) {
  const safeGroup = group.trim() || "Основные";
  return `${entity}/${safeGroup}`;
}

export default function HrFieldsPage() {
  const { check } = usePermission();
  const permissions = useAuthStore((s) => s.permissions);
  const isRoot = permissions.includes("*");
  const canRead = isRoot || check(Permissions.HR_FIELDS_READ);
  const canManage = isRoot || check(Permissions.HR_FIELDS_MANAGE);

  const [fields, setFields] = useState<HrCustomFieldDefinition[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeEntity, setActiveEntity] = useState("employee");
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState<HrCustomFieldDefinitionInput & { entity: string; groupName: string }>(
    {
      key: "",
      label: "",
      type: "text",
      required: false,
      group: "Основные",
      groupName: "Основные",
      entity: "employee",
      order: 0,
      isActive: true,
      optionsJson: null,
    },
  );
  const [saving, setSaving] = useState(false);

  async function loadFields() {
    if (!canRead) return;
    setLoading(true);
    try {
      const res = await getHrCustomFieldDefinitions();
      setFields(res || []);
    } catch (e) {
      console.error(e);
      toast.error("Не удалось загрузить поля");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canRead]);

  const tabItems = useMemo(() => {
    return entityOptions.map((item) => item.value);
  }, []);

  async function handleCreate() {
    if (!draft.key.trim() || !draft.label.trim()) {
      toast.error("Укажите key и название");
      return;
    }
    setSaving(true);
    try {
      const payload: HrCustomFieldDefinitionInput = {
        key: draft.key.trim(),
        label: draft.label.trim(),
        type: draft.type,
        required: draft.required,
        group: formatGroup(draft.entity, draft.groupName),
        order: draft.order,
        isActive: draft.isActive,
        minLength: draft.minLength ?? null,
        maxLength: draft.maxLength ?? null,
        pattern: draft.pattern ?? null,
        placeholder: draft.placeholder ?? null,
        optionsJson: draft.optionsJson ?? null,
      };
      const res = await createHrCustomField(payload);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Поле создано");
      setCreateOpen(false);
      setDraft({
        key: "",
        label: "",
        type: "text",
        required: false,
        group: "Основные",
        groupName: "Основные",
        entity: activeEntity,
        order: 0,
        isActive: true,
        optionsJson: null,
      });
      await loadFields();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AccessGate capability={Permissions.HR_FIELDS_READ}>
      <div className="p-6 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">HR — Реестр полей</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Настройка полей по сущностям. Создание — через отдельное окно.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {canManage && (
              <Button view="action" onClick={() => setCreateOpen(true)}>
                Создать поле
              </Button>
            )}
            <Button view="flat" onClick={() => void loadFields()} loading={loading}>
              Обновить
            </Button>
          </div>
        </div>

        <Tabs value={activeEntity} onValueChange={(v) => setActiveEntity(v)} className="w-fit">
          <TabsList className="w-full justify-start h-auto p-1 bg-muted/30 rounded-lg gap-1">
            {entityOptions.map((entity) => (
              <TabsTrigger
                key={entity.value}
                value={entity.value}
                className="rounded-md px-4 py-2 text-[13px] font-medium transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm text-muted-foreground hover:text-foreground/80"
              >
                {entity.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {canManage ? (
          <HrCustomFieldsAdminSection fields={fields} entity={activeEntity} onReload={loadFields} />
        ) : (
          <div className="border border-border/40 rounded-xl p-6 space-y-4">
            <div className="text-sm text-muted-foreground">
              Недостаточно прав для изменения. Доступен только просмотр списка.
            </div>
          </div>
        )}
      </div>

      <MotionDialog open={createOpen} onOpenChange={(open) => setCreateOpen(open)}>
        <MotionDialogContent className="max-w-[720px] max-h-[90vh] flex flex-col p-0 rounded-2xl bg-background border border-border shadow-2xl overflow-hidden outline-none">
          <div className="p-6 border-b border-border/60">
            <MotionDialogHeader className="space-y-1">
              <MotionDialogTitle className="text-xl font-bold tracking-tight">Новое поле</MotionDialogTitle>
              <MotionDialogDescription className="text-sm text-muted-foreground/80">
                Укажите сущность, раздел и правила валидации. Поле появится сразу после сохранения.
              </MotionDialogDescription>
            </MotionDialogHeader>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Сущность"
                value={[draft.entity]}
                onUpdate={(v) => setDraft({ ...draft, entity: v[0] ?? "employee" })}
                options={entityOptions.map((item) => ({ value: item.value, content: item.label }))}
                size="l"
                width="max"
              />
              <TextInput
                label="Раздел"
                value={draft.groupName}
                onUpdate={(v) => setDraft({ ...draft, groupName: v })}
                placeholder="Основные"
                size="l"
              />
              <TextInput
                label="Key *"
                value={draft.key}
                onUpdate={(v) => setDraft({ ...draft, key: v })}
                placeholder="iin"
                size="l"
              />
              <TextInput
                label="Название *"
                value={draft.label}
                onUpdate={(v) => setDraft({ ...draft, label: v })}
                placeholder="ИИН"
                size="l"
              />
              <Select
                label="Тип"
                value={[draft.type]}
                onUpdate={(v) => setDraft({ ...draft, type: (v[0] ?? "text") as HrCustomFieldType })}
                options={typeOptions}
                size="l"
                width="max"
              />
              <TextInput
                label="Порядок"
                value={String(draft.order)}
                onUpdate={(v) => setDraft({ ...draft, order: Number(v || 0) })}
                size="l"
                type="number"
              />
              <TextInput
                label="Макс. длина"
                value={draft.maxLength == null ? "" : String(draft.maxLength)}
                onUpdate={(v) => setDraft({ ...draft, maxLength: v ? Number(v) : null })}
                size="l"
                type="number"
              />
              <TextInput
                label="Мин. длина"
                value={draft.minLength == null ? "" : String(draft.minLength)}
                onUpdate={(v) => setDraft({ ...draft, minLength: v ? Number(v) : null })}
                size="l"
                type="number"
              />
              <TextInput
                label="Placeholder"
                value={draft.placeholder ?? ""}
                onUpdate={(v) => setDraft({ ...draft, placeholder: v })}
                size="l"
              />
              <TextInput
                label="Паттерн"
                value={draft.pattern ?? ""}
                onUpdate={(v) => setDraft({ ...draft, pattern: v })}
                size="l"
              />
              <TextInput
                label="Options JSON"
                value={draft.optionsJson ?? ""}
                onUpdate={(v) => setDraft({ ...draft, optionsJson: v })}
                size="l"
                placeholder='["A","B"]'
              />
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <Switch checked={draft.required} onCheckedChange={(checked) => setDraft({ ...draft, required: checked })} />
                <div className="text-sm text-muted-foreground">Обязательное</div>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={draft.isActive} onCheckedChange={(checked) => setDraft({ ...draft, isActive: checked })} />
                <div className="text-sm text-muted-foreground">Активно</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border/60 p-6">
            <Button view="flat" onClick={() => setCreateOpen(false)}>
              Отмена
            </Button>
            <Button view="action" onClick={() => void handleCreate()} loading={saving}>
              Создать поле
            </Button>
          </div>
        </MotionDialogContent>
      </MotionDialog>
    </AccessGate>
  );
}


