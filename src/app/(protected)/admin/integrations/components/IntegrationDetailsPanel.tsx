"use client";

import { useMemo, useState } from "react";
import { Icon } from "@gravity-ui/uikit";
import { TrashBin, Key, ChevronDown, Check, Xmark, Pencil } from "@gravity-ui/icons";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { cn } from "@/lib/utils";

export interface IntegrationDraft {
  name: string;
  description: string;
  accessLevel: "system" | "limited";
  isDiscountPartner: boolean;
  profileFields: string[];
  metadata?: Record<string, any>;
}

interface IntegrationDetailsPanelProps {
  draft: IntegrationDraft;
  onUpdate: (updates: Partial<IntegrationDraft>) => void;
  onTabChange?: (tab: string) => void;
}

const PROFILE_FIELD_SUGGESTIONS = [
  { key: "user.id", label: "ID пользователя" },
  { key: "user.firstName", label: "Имя" },
  { key: "user.lastName", label: "Фамилия" },
  { key: "user.phone", label: "Телефон" },
  { key: "loyalty.level", label: "Уровень лояльности" },
  { key: "loyalty.points", label: "Баллы" },
  { key: "loyalty.canBurn", label: "Можно списывать" },
  { key: "meta.serverTime", label: "Время сервера" },
];

function normalizeFieldKey(value: string) {
  return value.trim();
}

export function IntegrationDetailsPanel({ draft, onUpdate, onTabChange }: IntegrationDetailsPanelProps) {
  const [profileDraft, setProfileDraft] = useState("");
  const userPreviewFields = useMemo(
    () => draft.profileFields.filter((field) => field.toLowerCase().startsWith("user.")),
    [draft.profileFields],
  );
  const loyaltyPreviewFields = useMemo(
    () => draft.profileFields.filter((field) => field.toLowerCase().startsWith("loyalty.")),
    [draft.profileFields],
  );
  const metaPreviewFields = useMemo(
    () => draft.profileFields.filter((field) => field.toLowerCase().startsWith("meta.")),
    [draft.profileFields],
  );

  const previewPayload = useMemo(() => {
    const blocks: string[] = [];

    if (userPreviewFields.length > 0) {
      blocks.push(
        `  "user": {\n    ${userPreviewFields
          .map((field) => `"${field.split(".")[1]}": "..."`)
          .join(",\n    ")}\n  }`,
      );
    }

    if (loyaltyPreviewFields.length > 0) {
      blocks.push(
        `  "loyalty": {\n    ${loyaltyPreviewFields
          .map((field) => `"${field.split(".")[1]}": "..."`)
          .join(",\n    ")}\n  }`,
      );
    }

    if (metaPreviewFields.length > 0) {
      blocks.push(
        `  "meta": {\n    ${metaPreviewFields
          .map((field) => `"${field.split(".")[1]}": "..."`)
          .join(",\n    ")}\n  }`,
      );
    }

    if (blocks.length === 0) {
      return "{\n}";
    }

    return `{\n${blocks.join(",\n")}\n}`;
  }, [userPreviewFields, loyaltyPreviewFields, metaPreviewFields]);

  const profileFieldKeys = useMemo(
    () => new Set(draft.profileFields.map((field) => field.toLowerCase())),
    [draft.profileFields],
  );

  const addProfileField = (value?: string) => {
    const rawValue = value ?? profileDraft;
    const normalized = normalizeFieldKey(rawValue);
    if (!normalized) return;

    const prev = draft.profileFields;
    const exists = prev.some((field) => field.toLowerCase() === normalized.toLowerCase());

    if (!exists) {
      onUpdate({ profileFields: [...prev, normalized] });
    }
    setProfileDraft("");
  };

  const removeProfileField = (value: string) => {
    onUpdate({ profileFields: draft.profileFields.filter((field) => field !== value) });
  };

  return (
    <div className="h-full p-8 overflow-y-auto">
      <div className="w-full space-y-8">

        <div className="grid grid-cols-12 gap-8">
          {/* Main Column (Full Width) */}
          <div className="col-span-12 space-y-8">
            <div className="grid grid-cols-12 gap-6 items-end">
              <div className="col-span-12 md:col-span-5">
                <Input
                  label="Название интеграции"
                  value={draft.name}
                  onUpdate={(val) => onUpdate({ name: val })}
                  placeholder="Название"
                  size="l"
                  className="w-full"
                />
              </div>
              <div className="col-span-12 md:col-span-3">
                <Select
                  label="Уровень доступа"
                  value={draft.accessLevel}
                  onChange={(value) => onUpdate({ accessLevel: value === "system" ? "system" : "limited" })}
                  options={[
                    { value: "limited", label: "Ограниченный" },
                    { value: "system", label: "Системный" },
                  ]}
                  size="l"
                  className="w-full"
                />
              </div>
              <div className="col-span-12 md:col-span-4 pb-[1px]">
                <div className="mb-3 block text-[13px] font-medium text-muted-foreground">Тип интеграции</div>
                <SwitchCard
                  label="Партнерская интеграция"
                  checked={draft.isDiscountPartner}
                  onCheckedChange={(val) => onUpdate({ isDiscountPartner: val })}
                  className="w-full"
                />
              </div>

              <div className="col-span-12">
                <Input
                  label="Описание"
                  value={draft.description}
                  onUpdate={(val) => onUpdate({ description: val })}
                  placeholder="Краткое описание назначения интеграции"
                  size="l"
                  className="w-full"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4">
              {draft.accessLevel === "system" ? (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-6 space-y-2">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm">
                    <Icon data={Icon} size={18} /> {/* Using generic Icon as placeholder or import proper one */}
                    <span>Системный доступ</span>
                  </div>
                  <p className="text-sm text-foreground/80">
                    Системные интеграции имеют полный доступ ко всем полям профиля пользователя.
                    Ограничение полей не применяется.
                  </p>
                </div>
              ) : !draft.isDiscountPartner ? null : (
                <>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <label className="text-[14px] font-semibold text-foreground">Схема ответа (JSON Schema)</label>
                      <p className="text-[11px] text-muted-foreground max-w-[500px]">
                        Определяет структуру данных, отправляемую партеру.
                        Поля <span className="font-mono text-xs text-blue-400">user.*</span> и <span className="font-mono text-xs text-indigo-400">loyalty.*</span> заполняются автоматически.
                        Поля <span className="font-mono text-xs text-orange-400">meta.*</span> берут значения из вкладки <b>Метаданные</b>.
                      </p>
                    </div>
                    <span className="text-[12px] text-muted-foreground self-start mt-1">
                      {draft.profileFields.length} {draft.profileFields.length === 1 ? 'поле' : 'полей'}
                    </span>
                  </div>

                  <div className="rounded-xl border border-border/40 bg-surface/30 p-6 space-y-6">

                    {/* 1. Add New Field Area */}
                    <div className="space-y-4">
                      <div className="flex gap-3">
                        <Input
                          value={profileDraft}
                          onUpdate={setProfileDraft}
                          placeholder="Введите ключ поля (например loyalty.level)..."
                          size="l"
                          className="flex-1"
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              addProfileField();
                            }
                          }}
                        />
                        <Button size="l" view="normal" onClick={() => addProfileField()}>
                          Добавить в схему
                        </Button>
                      </div>

                      {/* Quick Suggestions - Horizontal Scrollable for friendliness */}
                      <div className="flex flex-wrap gap-2">
                        {PROFILE_FIELD_SUGGESTIONS.map((item) => (
                          <div
                            key={item.key}
                            onClick={() => addProfileField(item.key)}
                            className={cn(
                              "cursor-pointer px-3 py-1.5 rounded-[6px] text-[12px] font-medium transition-all border select-none",
                              profileFieldKeys.has(item.key.toLowerCase())
                                ? "bg-secondary/40 text-muted-foreground border-transparent opacity-50 cursor-not-allowed" // Already added
                                : "bg-secondary hover:bg-secondary/80 text-secondary-foreground border-transparent shadow-sm hover:shadow-md" // Suggestion
                            )}
                          >
                            {item.label}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2. List of Added Fields - Grid Layout & Scrollable for Scalability */}
                    <div className="border-t border-border/40 pt-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-[13px] font-medium text-foreground">Настроенные поля</h3>
                        {metaPreviewFields.length > 0 && onTabChange && (
                          <Button view="flat" size="s" onClick={() => onTabChange("metadata")} className="text-orange-500 hover:text-orange-600">
                            Настроить значения (Metadata) →
                          </Button>
                        )}
                      </div>

                      {draft.profileFields.length > 0 ? (
                        <div className="max-h-[300px] overflow-y-auto custom-scrollbar pr-2 -mr-2">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                            {draft.profileFields.map((field) => (
                              <div
                                key={field}
                                className={cn(
                                  "group flex items-center justify-between gap-2 rounded-lg border px-3 h-[42px] text-[13px] font-medium shadow-sm transition-all",
                                  field.startsWith("meta.")
                                    ? "bg-orange-500/5 border-orange-500/20 text-orange-900 dark:text-orange-100"
                                    : "bg-secondary/50 hover:bg-secondary border-transparent hover:border-border/50 text-foreground"
                                )}
                              >
                                <div className="flex items-center gap-1">
                                  <span className="truncate" title={field}>{field}</span>
                                  {field.startsWith("meta.") && onTabChange && (
                                    <button
                                      type="button"
                                      onClick={() => onTabChange("metadata")}
                                      className="p-1 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 rounded-md transition-colors"
                                      title="Редактировать значение во вкладке Метаданные"
                                    >
                                      <Icon data={Pencil} size={12} />
                                    </button>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors opacity-100 outline-none cursor-pointer"
                                  onClick={() => removeProfileField(field)}
                                >
                                  <Icon data={Xmark} size={16} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground border border-dashed border-border/40 rounded-lg bg-secondary/20">
                          <span className="text-[13px]">Нет добавленных полей</span>
                          <span className="text-[12px] opacity-60 mt-1">Данные не будут передаваться партнеру</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* JSON Preview Block */}
                  <div className="pt-4">
                    <div className="text-[12px] font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
                      Структура ответа (Preview)
                    </div>
                    <div className="bg-slate-950 rounded-lg border border-border/50 p-4 font-mono text-xs text-blue-300 overflow-x-auto">
                      <pre>
                        {previewPayload}
                      </pre>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      * Это примерная структура JSON, которую получит партнер.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div >
      </div >
    </div >
  );
}
