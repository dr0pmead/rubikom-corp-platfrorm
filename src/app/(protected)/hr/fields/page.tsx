"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { toast } from "@/lib/toast";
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
import { MultiValueInput } from "@/components/rplus-ui/MultiValueInput";
import { parseHrFieldOptions, serializeHrFieldOptions, type HrFieldOptions } from "@/lib/hr/fieldOptions";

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
  if (!raw) return { entity: "employee", tab: "Профиль", section: "Основные" };
  if (raw.includes("/")) {
    const [entity, tab, ...rest] = raw.split("/");
    if (!tab) return { entity: entity || "employee", tab: "Профиль", section: "Основные" };
    const section = rest.join("/") || "Основные";
    return { entity: entity || "employee", tab, section };
  }
  return { entity: "employee", tab: "Профиль", section: raw || "Основные" };
}

function formatGroup(entity: string, tab: string, section: string) {
  const safeTab = tab.trim() || "Профиль";
  const safeSection = section.trim() || "Основные";
  return `${entity}/${safeTab}/${safeSection}`;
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
  const [editField, setEditField] = useState<
    (HrCustomFieldDefinition & { entity: string; tabName: string; sectionName: string; options: HrFieldOptions }) | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<HrCustomFieldDefinitionInput & { entity: string; tabName: string; sectionName: string; options: HrFieldOptions }>(
    {
      key: "",
      label: "",
      type: "text",
      required: false,
      group: "Основные",
      tabName: "Профиль",
      sectionName: "Основные",
      entity: "employee",
      order: 0,
      isActive: true,
      optionsJson: null,
      options: { showInCreate: true, showInEdit: true },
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
        const aParts = splitGroup(a.group);
        const bParts = splitGroup(b.group);
        const tabCompare = aParts.tab.localeCompare(bParts.tab);
        if (tabCompare !== 0) return tabCompare;
        const sectionCompare = aParts.section.localeCompare(bParts.section);
        if (sectionCompare !== 0) return sectionCompare;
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
    setEditField({
      ...selectedField,
      entity: parts.entity,
      tabName: parts.tab,
      sectionName: parts.section,
      options: parseHrFieldOptions(selectedField.optionsJson),
    });
  }, [selectedField]);

  const updateDraftOptions = (patch: Partial<HrFieldOptions>) => {
    setDraft((prev) => ({ ...prev, options: { ...prev.options, ...patch } }));
  };

  const updateEditOptions = (patch: Partial<HrFieldOptions>) => {
    setEditField((prev) => (prev ? { ...prev, options: { ...prev.options, ...patch } } : prev));
  };

  async function handleCreate() {
    if (!draft.key.trim() || !draft.label.trim()) {
      toast.error("Укажите key и название");
      return;
    }
    setSaving(true);
    try {
      const optionsJson = serializeHrFieldOptions(draft.options);
      const payload: HrCustomFieldDefinitionInput = {
        key: draft.key.trim(),
        label: draft.label.trim(),
        type: draft.type,
        required: draft.required,
        group: formatGroup(draft.entity, draft.tabName, draft.sectionName),
        order: draft.order,
        isActive: draft.isActive,
        minLength: draft.minLength ?? null,
        maxLength: draft.maxLength ?? null,
        pattern: draft.pattern ?? null,
        placeholder: draft.placeholder ?? null,
        optionsJson,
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
        tabName: "Профиль",
        sectionName: "Основные",
        entity: activeEntity,
        order: 0,
        isActive: true,
        optionsJson: null,
        options: { showInCreate: true, showInEdit: true },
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
      const optionsJson = serializeHrFieldOptions(editField.options);
      const res = await updateHrCustomField(editField.id, {
        label: editField.label,
        type: editField.type,
        required: editField.required,
        group: formatGroup(editField.entity, editField.tabName, editField.sectionName),
        order: editField.order,
        isActive: editField.isActive,
        minLength: editField.minLength ?? null,
        maxLength: editField.maxLength ?? null,
        pattern: editField.pattern ?? null,
        placeholder: editField.placeholder ?? null,
        optionsJson,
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
            <h1 className="text-2xl font-semibold tracking-tight">Поля профиля</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Единый реестр полей и вкладок для профилей сотрудников, семьи, документов и организации.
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
                  <th className="px-5 py-3 w-[14%]">Вкладка</th>
                  <th className="px-5 py-3 w-[14%]">Раздел</th>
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
                          {field.isSystem ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted/40 text-muted-foreground border border-border/60">
                              системное
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted/20 text-muted-foreground border border-border/50">
                              пользовательское
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">{field.key}</div>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground font-mono">{field.key}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{typeLabels[field.type] ?? field.type}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{parts.tab}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{parts.section}</td>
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
                    <td colSpan={7} className="px-5 py-8 text-sm text-muted-foreground text-center">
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
                  className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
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
                        label="Вкладка"
                        value={editField.tabName}
                        onUpdate={(v) => setEditField({ ...editField, tabName: v })}
                        placeholder="Профиль"
                        size="l"
                        disabled={!canManage || editField.isSystem}
                      />
                      <TextInput
                        label="Раздел"
                        value={editField.sectionName}
                        onUpdate={(v) => setEditField({ ...editField, sectionName: v })}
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
                      {editField.type === "select" && (
                        <div className="md:col-span-2">
                          <label className="block text-[13px] font-medium text-muted-foreground mb-1.5 ml-1">
                            Значения списка
                          </label>
                          <MultiValueInput
                            values={(editField.options.options as Array<string | number>) ?? []}
                            onChange={(next) => updateEditOptions({ options: next as HrFieldOptions["options"] })}
                            disabled={!canManage || editField.isSystem}
                            placeholder="Добавить значение"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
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
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={editField.options.showInCreate !== false}
                          onCheckedChange={(checked) => updateEditOptions({ showInCreate: checked })}
                          disabled={!canManage || editField.isSystem}
                        />
                        <div className="text-sm text-muted-foreground">Показывать при создании</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={editField.options.showInEdit !== false}
                          onCheckedChange={(checked) => updateEditOptions({ showInEdit: checked })}
                          disabled={!canManage || editField.isSystem}
                        />
                        <div className="text-sm text-muted-foreground">Показывать при редактировании</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={Boolean(editField.options.readOnlyCreate)}
                          onCheckedChange={(checked) => updateEditOptions({ readOnlyCreate: checked })}
                          disabled={!canManage || editField.isSystem}
                        />
                        <div className="text-sm text-muted-foreground">Только чтение (создание)</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={Boolean(editField.options.readOnlyEdit)}
                          onCheckedChange={(checked) => updateEditOptions({ readOnlyEdit: checked })}
                          disabled={!canManage || editField.isSystem}
                        />
                        <div className="text-sm text-muted-foreground">Только чтение (редактирование)</div>
                      </div>
                      {(editField.type === "select" || editField.type === "file") && (
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={Boolean(editField.options.multiple)}
                            onCheckedChange={(checked) => updateEditOptions({ multiple: checked })}
                            disabled={!canManage || editField.isSystem}
                          />
                          <div className="text-sm text-muted-foreground">Множественное значение</div>
                        </div>
                      )}
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={Boolean(editField.options.inLink)}
                          onCheckedChange={(checked) => updateEditOptions({ inLink: checked })}
                          disabled={!canManage || editField.isSystem}
                        />
                        <div className="text-sm text-muted-foreground">В ссылке элемента</div>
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
                Укажите сущность, вкладку, раздел и правила валидации. Поле появится сразу после сохранения.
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
                label="Вкладка"
                value={draft.tabName}
                onUpdate={(v) => setDraft({ ...draft, tabName: v })}
                placeholder="Профиль"
                size="l"
              />
              <TextInput
                label="Раздел"
                value={draft.sectionName}
                onUpdate={(v) => setDraft({ ...draft, sectionName: v })}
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
              {draft.type === "select" && (
                <div className="md:col-span-2">
                  <label className="block text-[13px] font-medium text-muted-foreground mb-1.5 ml-1">
                    Значения списка
                  </label>
                  <MultiValueInput
                    values={(draft.options.options as Array<string | number>) ?? []}
                    onChange={(next) => updateDraftOptions({ options: next as HrFieldOptions["options"] })}
                    placeholder="Добавить значение"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3">
                <Switch checked={draft.required} onCheckedChange={(checked) => setDraft({ ...draft, required: checked })} />
                <div className="text-sm text-muted-foreground">Обязательное</div>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={draft.isActive} onCheckedChange={(checked) => setDraft({ ...draft, isActive: checked })} />
                <div className="text-sm text-muted-foreground">Активно</div>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={draft.options.showInCreate !== false}
                  onCheckedChange={(checked) => updateDraftOptions({ showInCreate: checked })}
                />
                <div className="text-sm text-muted-foreground">Показывать при создании</div>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={draft.options.showInEdit !== false}
                  onCheckedChange={(checked) => updateDraftOptions({ showInEdit: checked })}
                />
                <div className="text-sm text-muted-foreground">Показывать при редактировании</div>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={Boolean(draft.options.readOnlyCreate)}
                  onCheckedChange={(checked) => updateDraftOptions({ readOnlyCreate: checked })}
                />
                <div className="text-sm text-muted-foreground">Только чтение (создание)</div>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={Boolean(draft.options.readOnlyEdit)}
                  onCheckedChange={(checked) => updateDraftOptions({ readOnlyEdit: checked })}
                />
                <div className="text-sm text-muted-foreground">Только чтение (редактирование)</div>
              </div>
              {(draft.type === "select" || draft.type === "file") && (
                <div className="flex items-center gap-3">
                  <Switch
                    checked={Boolean(draft.options.multiple)}
                    onCheckedChange={(checked) => updateDraftOptions({ multiple: checked })}
                  />
                  <div className="text-sm text-muted-foreground">Множественное значение</div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Switch
                  checked={Boolean(draft.options.inLink)}
                  onCheckedChange={(checked) => updateDraftOptions({ inLink: checked })}
                />
                <div className="text-sm text-muted-foreground">В ссылке элемента</div>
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
