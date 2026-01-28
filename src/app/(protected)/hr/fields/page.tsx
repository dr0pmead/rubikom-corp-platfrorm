"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { toast } from "sonner";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { useAuthStore } from "@/lib/auth/store";
import { usePermission } from "@/hooks/usePermission";
import {
  createHrCustomField,
  deleteHrCustomField,
  getHrCustomFieldDefinitions,
  updateHrCustomField,
  type HrCustomFieldDefinition,
  type HrCustomFieldDefinitionInput,
  type HrCustomFieldType,
} from "@/lib/hr/api";
import {
  MotionDialog,
  MotionDialogContent,
  MotionDialogDescription,
  MotionDialogHeader,
  MotionDialogTitle,
} from "@/components/ui/motion-dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Xmark } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";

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

const typeLabels: Record<string, string> = {
  text: "Текст",
  number: "Число",
  date: "Дата",
  select: "Список",
  checkbox: "Да/Нет",
  file: "Файл",
  textarea: "Многострочный текст",
};

function splitGroup(raw?: string | null) {
  if (!raw) return { entity: "employee", group: "Основные" };
  if (raw.includes("/")) {
    const [entity, ...rest] = raw.split("/");
    const group = rest.join("/") || "Основные";
    return { entity: entity || "employee", group };
  }
  return { entity: "employee", group: raw || "Основные" };
}

function formatGroup(entity: string, group: string) {
  const safeGroup = group.trim() || "Основные";
  return `${entity}/${safeGroup}`;
}

function getEntityLabel(entity: string) {
  return entityOptions.find((item) => item.value === entity)?.label ?? entity;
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedField, setSelectedField] = useState<HrCustomFieldDefinition | null>(null);
  const [editField, setEditField] = useState<(HrCustomFieldDefinition & { entity: string; groupName: string }) | null>(null);
  const [saving, setSaving] = useState(false);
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

  const filteredFields = useMemo(() => {
    return fields
      .filter((field) => splitGroup(field.group).entity === activeEntity)
      .sort((a, b) => {
        const group = splitGroup(a.group).group.localeCompare(splitGroup(b.group).group);
        if (group !== 0) return group;
        if (a.order !== b.order) return a.order - b.order;
        return a.label.localeCompare(b.label);
      });
  }, [fields, activeEntity]);

  useEffect(() => {
    if (!selectedField) {
      setEditField(null);
      return;
    }
    const parts = splitGroup(selectedField.group);
    setEditField({ ...selectedField, entity: parts.entity, groupName: parts.group });
  }, [selectedField]);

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

  async function handleSave() {
    if (!editField) return;
    if (editField.isSystem) {
      toast.error("Системные поля нельзя редактировать");
      return;
    }
    setSaving(true);
    try {
      const res = await updateHrCustomField(editField.id, {
        label: editField.label,
        type: editField.type,
        required: editField.required,
        group: formatGroup(editField.entity, editField.groupName),
        order: editField.order,
        isActive: editField.isActive,
        minLength: editField.minLength ?? null,
        maxLength: editField.maxLength ?? null,
        pattern: editField.pattern ?? null,
        placeholder: editField.placeholder ?? null,
        optionsJson: editField.optionsJson ?? null,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Поле обновлено");
      setDrawerOpen(false);
      await loadFields();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editField) return;
    if (editField.isSystem) {
      toast.error("Системные поля нельзя удалять");
      return;
    }
    setSaving(true);
    try {
      const res = await deleteHrCustomField(editField.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Поле удалено");
      setDrawerOpen(false);
      await loadFields();
    } finally {
      setSaving(false);
    }
  }

  function openField(field: HrCustomFieldDefinition) {
    setSelectedField(field);
    setDrawerOpen(true);
  }

  return (
    <AccessGate capability={Permissions.HR_FIELDS_READ}>
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">HR — Реестр полей</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Табличный список по сущностям. Редактирование — в панели справа.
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

        <div className="bg-surface rounded-2xl border border-border/40 shadow-sm">
          <div className="px-5 py-3 border-b border-border/40 text-xs text-muted-foreground flex items-center justify-between">
            <span>Поля: {filteredFields.length}</span>
            {!canManage && <span>Доступ только для просмотра</span>}
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground border-b border-border/40">
                <tr className="text-left">
                  <th className="px-5 py-3 w-[28%]">Название</th>
                  <th className="px-5 py-3 w-[18%]">Key</th>
                  <th className="px-5 py-3 w-[12%]">Тип</th>
                  <th className="px-5 py-3 w-[18%]">Раздел</th>
                  <th className="px-5 py-3 w-[12%]">Статус</th>
                  <th className="px-5 py-3 w-[12%]">Сущность</th>
                </tr>
              </thead>
              <tbody>
                {filteredFields.map((field) => {
                  const parts = splitGroup(field.group);
                  return (
                    <tr
                      key={field.id}
                      className="border-b border-border/30 hover:bg-muted/20 transition-colors cursor-pointer"
                      onClick={() => openField(field)}
                    >
                      <td className="px-5 py-3">
                        <div className="font-medium text-foreground flex items-center gap-2">
                          {field.label}
                          {field.isSystem && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted/40 text-muted-foreground border border-border/60">
                              системное
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">{field.key}</div>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground font-mono">{field.key}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{typeLabels[field.type] ?? field.type}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{parts.group}</td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-1 text-[11px]">
                          {field.required && (
                            <span className="px-2 py-0.5 rounded-full bg-muted/30 text-muted-foreground border border-border/50">
                              обязательное
                            </span>
                          )}
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full border text-muted-foreground",
                              field.isActive ? "bg-muted/30 border-border/60" : "bg-muted/10 border-border/40",
                            )}
                          >
                            {field.isActive ? "активно" : "выключено"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{getEntityLabel(parts.entity)}</td>
                    </tr>
                  );
                })}
                {filteredFields.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-sm text-muted-foreground text-center">
                      Поля не настроены.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <DialogPrimitive.Root open={drawerOpen} onOpenChange={(open) => !open && setDrawerOpen(false)}>
        <AnimatePresence>
          {drawerOpen && editField && (
            <DialogPrimitive.Portal forceMount>
              <DialogPrimitive.Overlay asChild>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
                />
              </DialogPrimitive.Overlay>
              <DialogPrimitive.Content asChild>
                <motion.div
                  initial={{ x: "100%", opacity: 0.5 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: "100%", opacity: 0.5 }}
                  transition={{ type: "spring", stiffness: 350, damping: 40 }}
                  className="fixed right-3 top-3 bottom-3 z-50 w-full max-w-[820px] bg-background border border-border shadow-2xl rounded-2xl flex flex-col overflow-hidden"
                >
                  <div className="flex items-center justify-between px-6 py-5 border-b border-border/40">
                    <div className="space-y-1">
                      <div className="text-xs uppercase tracking-widest text-muted-foreground">Поле</div>
                      <div className="text-lg font-semibold text-foreground flex items-center gap-2">
                        {editField.label}
                        {editField.isSystem && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted/40 text-muted-foreground border border-border/60">
                            системное
                          </span>
                        )}
                      </div>
                    </div>
                    <Button view="flat" size="s" onClick={() => setDrawerOpen(false)}>
                      <Icon data={Xmark} />
                    </Button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Select
                        label="Сущность"
                        value={[editField.entity]}
                        onUpdate={(v) => setEditField({ ...editField, entity: v[0] ?? "employee" })}
                        options={entityOptions.map((item) => ({ value: item.value, content: item.label }))}
                        size="l"
                        width="max"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Раздел"
                        value={editField.groupName}
                        onUpdate={(v) => setEditField({ ...editField, groupName: v })}
                        placeholder="Основные"
                        size="l"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput label="Key" value={editField.key} size="l" disabled />
                      <TextInput
                        label="Название"
                        value={editField.label}
                        onUpdate={(v) => setEditField({ ...editField, label: v })}
                        size="l"
                        disabled={!canManage || editField.isSystem}
                      />
                      <Select
                        label="Тип"
                        value={[editField.type]}
                        onUpdate={(v) => setEditField({ ...editField, type: (v[0] ?? "text") as HrCustomFieldType })}
                        options={typeOptions}
                        size="l"
                        width="max"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Порядок"
                        value={String(editField.order)}
                        onUpdate={(v) => setEditField({ ...editField, order: Number(v || 0) })}
                        size="l"
                        type="number"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Макс. длина"
                        value={editField.maxLength == null ? "" : String(editField.maxLength)}
                        onUpdate={(v) => setEditField({ ...editField, maxLength: v ? Number(v) : null })}
                        size="l"
                        type="number"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Мин. длина"
                        value={editField.minLength == null ? "" : String(editField.minLength)}
                        onUpdate={(v) => setEditField({ ...editField, minLength: v ? Number(v) : null })}
                        size="l"
                        type="number"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Placeholder"
                        value={editField.placeholder ?? ""}
                        onUpdate={(v) => setEditField({ ...editField, placeholder: v })}
                        size="l"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Паттерн"
                        value={editField.pattern ?? ""}
                        onUpdate={(v) => setEditField({ ...editField, pattern: v })}
                        size="l"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Options JSON"
                        value={editField.optionsJson ?? ""}
                        onUpdate={(v) => setEditField({ ...editField, optionsJson: v })}
                        size="l"
                        placeholder='["A","B"]'
                        disabled={!canManage || editField.isSystem}
                      />
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={editField.required}
                          onCheckedChange={(checked) => setEditField({ ...editField, required: checked })}
                          disabled={!canManage || editField.isSystem}
                        />
                        <div className="text-sm text-muted-foreground">Обязательное</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={editField.isActive}
                          onCheckedChange={(checked) => setEditField({ ...editField, isActive: checked })}
                          disabled={!canManage || editField.isSystem}
                        />
                        <div className="text-sm text-muted-foreground">Активно</div>
                      </div>
                    </div>

                    {editField.isSystem && (
                      <div className="text-xs text-muted-foreground">
                        Системные поля нельзя редактировать или удалять.
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-3 border-t border-border/40 px-6 py-4">
                    {canManage && !editField.isSystem && (
                      <Button view="flat-danger" onClick={() => void handleDelete()} loading={saving}>
                        Удалить
                      </Button>
                    )}
                    <Button view="flat" onClick={() => setDrawerOpen(false)}>
                      Закрыть
                    </Button>
                    {canManage && !editField.isSystem && (
                      <Button view="action" onClick={() => void handleSave()} loading={saving}>
                        Сохранить
                      </Button>
                    )}
                  </div>
                </motion.div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>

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
