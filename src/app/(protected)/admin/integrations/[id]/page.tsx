"use client";

import { useMemo, useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Icon } from "@gravity-ui/uikit";
import { Key, Power, TrashBin, ChevronDown, Plus, CircleQuestion, Gear, Heading, SquareDashed, LayoutList, Globe, Smartphone, Picture as ImageIcon } from "@gravity-ui/icons";
import { useMetaFieldTemplates } from "@/lib/meta/hooks";
import { cn } from "@/lib/utils";

import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { Button } from "@/components/rplus-ui/Button";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import {
  MotionDialog,
  MotionDialogContent,
  MotionDialogDescription,
  MotionDialogHeader,
  MotionDialogTitle,
} from "@/components/ui/motion-dialog";

import { useIntegrationsContext } from "../context/IntegrationsContext";
import { IntegrationDetailsPanel, IntegrationDraft } from "../components/IntegrationDetailsPanel";
import { AuditLogTable } from "../components/AuditLogTable";
import { IntegrationStats } from "../components/IntegrationStats";
import { IntegrationKeyManager } from "../components/IntegrationKeyManager";
import { MetadataEditor } from "@/components/rplus-ui/meta/MetadataEditor";
import { PartnerProfileEditor } from "@/components/rplus-ui/meta/PartnerProfileEditor";
import { requestIntegrationKey, updateIntegrationPartner } from "@/lib/integration/api";
import { useAdvancedModeAccess } from "@/lib/meta/advanced";
import { MetaContextPolicies } from "@/lib/meta/context";

const INTEGRATION_META_ENTITY_KEY = "integration_partner";
const INTEGRATION_META_ENTITY_TITLE = "Интеграции: Партнёры";
const INTEGRATION_META_ENTITY_DESCRIPTION = "Ноукод-поля партнёров интеграций";

export default function IntegrationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { integrations, isLoading, setIntegrationActive, removeIntegration, reload } = useIntegrationsContext();
  const integrationId = String(params?.id ?? "");

  const integration = useMemo(
    () => integrations.find((item) => item.id === integrationId) ?? null,
    [integrations, integrationId],
  );

  // State for form draft (Lifted state for "Overview" tab) - MOVED UP
  const [draft, setDraft] = useState<IntegrationDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { fields: metaFields, loading: isLoadingTemplates, reload: reloadTemplates } = useMetaFieldTemplates(INTEGRATION_META_ENTITY_KEY, {
    autoCreate: true,
    title: INTEGRATION_META_ENTITY_TITLE,
    description: INTEGRATION_META_ENTITY_DESCRIPTION,
  });
  const contextPolicy = MetaContextPolicies.integrationPartnerMetadata;

  // Tabs State
  const [activeTab, setActiveTab] = useState("overview");

  // Force reload templates when entering metadata-heavy tabs
  useEffect(() => {
    if (activeTab === "profile" || activeTab === "metadata") {
      void reloadTemplates();
    }
  }, [activeTab, reloadTemplates]);

  // State for actions
  const [isRequestingKey, setIsRequestingKey] = useState(false);
  const [isTogglingAccess, setIsTogglingAccess] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);


  // Sync draft with integration data on load
  useEffect(() => {
    if (integration) {
      setDraft({
        name: integration.title,
        description: integration.description ?? "",
        accessLevel: integration.accessLevel ?? "limited",
        isDiscountPartner: Boolean(integration.isDiscountPartner),
        profileFields: integration.profileFields ?? [],
        metadata: integration.metadata ?? {},
      });
    }
  }, [integration]);

  // Dirty check
  const isDirty = useMemo(() => {
    if (!integration || !draft) return false;

    // Check primitive fields
    if (draft.name.trim() !== integration.title) return true;
    if (draft.description.trim() !== (integration.description ?? "")) return true;
    if (draft.accessLevel !== (integration.accessLevel ?? "limited")) return true;
    if (draft.isDiscountPartner !== Boolean(integration.isDiscountPartner)) return true;

    // Check array fields (profileFields)
    const prevFields = integration.profileFields ?? [];
    if (draft.profileFields.length !== prevFields.length) return true;
    if (!draft.profileFields.every((f, i) => f === prevFields[i])) return true;

    // Check metadata
    const prevMeta = integration.metadata ?? {};
    const nextMeta = draft.metadata ?? {};
    const prevKeys = Object.keys(prevMeta);
    const nextKeys = Object.keys(nextMeta);

    if (prevKeys.length !== nextKeys.length) return true;
    // We use JSON.stringify for values to handle nested objects (like address, contacts) safely
    for (const key of prevKeys) {
      if (JSON.stringify(prevMeta[key]) !== JSON.stringify(nextMeta[key])) return true;
    }

    return false;
  }, [draft, integration]);

  const scanReadiness = useMemo(() => {
    if (!draft) return { canIssueKey: false, reason: "Выберите интеграцию для настройки" };
    if (!draft.isDiscountPartner) {
      return {
        canIssueKey: false,
        reason: "/scan доступен только для партнерских интеграций. Включите флаг «Партнерская интеграция»."
      };
    }
    if (!draft.profileFields || draft.profileFields.length === 0) {
      return {
        canIssueKey: false,
        reason: "Добавьте поля ответа (profile_fields) для /scan."
      };
    }
    return { canIssueKey: true, reason: "" };
  }, [draft]);


  const handleRequestKey = async () => {
    if (!integration) return;
    setIsRequestingKey(true);
    const result = await requestIntegrationKey(integration.id);
    setIsRequestingKey(false);
    if (!result.ok) {
      toast.error(result.error ?? "Не удалось отправить запрос на ключ");
      return;
    }
    toast.success("Запрос отправлен");
  };

  const handleToggleAccess = async () => {
    if (!integration) return;
    const next = !integration.isActive;
    setIsTogglingAccess(true);
    const result = await setIntegrationActive(integration.id, next);
    setIsTogglingAccess(false);
    if (!result.ok) {
      toast.error(result.error ?? "Не удалось обновить доступ");
      return;
    }
    toast.success(next ? "Доступ включен" : "Доступ отключен");
  };

  const handleDelete = async () => {
    if (!integration) return;
    setIsDeleting(true);
    const result = await removeIntegration(integration.id);
    setIsDeleting(false);
    if (!result.ok) {
      toast.error(result.error ?? "Не удалось удалить интеграцию");
      return;
    }
    toast.success("Интеграция удалена");
    router.push("/admin/integrations");
  };

  const handleSave = async () => {
    if (!integration || !draft || !isDirty) return;

    setIsSaving(true);
    const result = await updateIntegrationPartner(integration.id, {
      name: draft.name,
      description: draft.description || null,
      accessLevel: draft.accessLevel,
      isDiscountPartner: draft.isDiscountPartner,
      profileFields: draft.profileFields,
      metadata: draft.metadata,
    });

    setIsSaving(false);

    if (!result.ok) {
      toast.error(result.error ?? "Не удалось сохранить изменения");
      return;
    }
    toast.success("Изменения сохранены");
    await reload();
  };

  if (!integration && !isLoading) {
    return (
      <EmptyState
        title="Интеграция не найдена"
        description="Проверьте ссылку или вернитесь к списку интеграций."
        action={
          <Button view="flat" onClick={() => router.push("/admin/integrations")}>
            Вернуться
          </Button>
        }
      />
    );
  }

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageDetail
        title={integration?.title ?? "Интеграция"}
        isLoading={isLoading}
        onBack={() => router.push("/admin/integrations")}
        breadcrumbs={[
          { text: "Администрирование", action: () => router.push("/admin") },
          { text: "Интеграции", action: () => router.push("/admin/integrations") },
          { text: integration?.title ?? "Загрузка...", current: true },
        ]}
        badge={
          integration ? (
            <div className={`w-2.5 h-2.5 rounded-full ${integration.isActive
              ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]"
              : "bg-muted-foreground/30"
              }`} />
          ) : null
        }
        actions={
          <div className="flex items-center gap-2">
            {activeTab === "metadata" && availableTemplates.length > 0 && !isLoadingTemplates && (
              <div className="w-[200px] mr-2">
                <ActionMenu
                  align="end"
                  side="bottom"
                  trigger={
                    <Button
                      size="l"
                      view="normal"
                      className="gap-2 w-full justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Icon data={Plus} size={16} />
                        <span>Добавить параметр</span>
                      </div>
                      <Icon data={ChevronDown} size={16} className="text-muted-foreground" />
                    </Button>
                  }
                  items={[
                    [
                      ...availableTemplates.map(t => {
                        let IconComponent = CircleQuestion;
                        switch (t.dataType) {
                          case "text": IconComponent = Heading; break;
                          case "number": IconComponent = Heading; break;
                          case "boolean": IconComponent = SquareDashed; break;
                          case "image": case "file": case "gallery": IconComponent = ImageIcon; break;
                          case "contacts": IconComponent = Smartphone; break;
                          case "address": case "reference": IconComponent = Globe; break;
                          case "select": case "tags": IconComponent = LayoutList; break;
                        }

                        return {
                          label: t.title,
                          icon: IconComponent,
                          onClick: () => {
                            const newMeta = { ...(draft?.metadata || {}) };
                            // Default values logic
                            let defaultValue: any = "";
                            switch (t.dataType) {
                              case "boolean": defaultValue = false; break;
                              case "number": defaultValue = 0; break;
                              case "image": defaultValue = { url: "" }; break;
                              case "tags": case "gallery": defaultValue = []; break;
                              case "address": defaultValue = { text: "", lat: null, lng: null }; break;
                              case "contacts": defaultValue = { phone: "", email: "", website: "" }; break;
                              default: defaultValue = "";
                            }
                            setDraft(prev => prev ? ({ ...prev, metadata: { ...newMeta, [t.key]: defaultValue } }) : prev);
                          }
                        };
                      }),
                      {
                        label: "Управление полями...",
                        icon: Gear,
                        onClick: () => router.push("/admin/integrations/fields")
                      }
                    ]
                  ]}
                />
              </div>
            )}

            {integration && draft && activeTab !== "key" && activeTab !== "logs" && activeTab !== "stats" && (
              <>
                <Button
                  size="l"
                  view="normal"
                  onClick={handleToggleAccess}
                  disabled={isTogglingAccess}
                >
                  <Icon data={Power} size={16} />
                  <span className="ml-2">{integration.isActive ? "Отключить" : "Включить"}</span>
                </Button>
                <Button
                  size="l"
                  view="normal"
                  onClick={() => setConfirmDeleteOpen(true)}
                  disabled={isDeleting}
                >
                  <Icon data={TrashBin} size={16} />
                </Button>

                <div className="w-px h-6 bg-border/50 mx-2" />

                <Button
                  size="l"
                  view="action"
                  onClick={handleSave}
                  disabled={!isDirty || isSaving}
                >
                  {isSaving ? "Сохранение..." : "Сохранить"}
                </Button>
              </>
            )}
          </div>
        }
      >
        <div className="flex flex-col h-full">
          {/* Tabs Header */}
          <div className="flex items-center gap-1 border-b border-border/40 px-8 bg-surface/50 backdrop-blur-sm sticky top-0 z-10">
            <button
              onClick={() => setActiveTab("overview")}
              className={cn(
                "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                activeTab === "overview"
                  ? "border-brand-500 text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground/80"
              )}
            >
              Настройки
            </button>

            {/* Conditional Tabs */}
            {draft?.isDiscountPartner && (
              <>
                <button
                  onClick={() => setActiveTab("profile")}
                  className={cn(
                    "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                    activeTab === "profile"
                      ? "border-brand-500 text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground/80"
                  )}
                >
                  Профиль партнёра
                </button>
                <button
                  onClick={() => setActiveTab("metadata")}
                  className={cn(
                    "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                    activeTab === "metadata"
                      ? "border-brand-500 text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground/80"
                  )}
                >
                  Метаданные
                </button>
              </>
            )}

            <button
              onClick={() => setActiveTab("key")}
              className={cn(
                "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                activeTab === "key"
                  ? "border-brand-500 text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground/80"
              )}
            >
              Управление ключом
            </button>

            <button
              onClick={() => setActiveTab("logs")}
              className={cn(
                "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                activeTab === "logs"
                  ? "border-brand-500 text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground/80"
              )}
            >
              Аудит и логи
            </button>
            <button
              onClick={() => setActiveTab("stats")}
              className={cn(
                "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                activeTab === "stats"
                  ? "border-brand-500 text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground/80"
              )}
            >
              Статистика
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-hidden relative">
            {activeTab === "overview" && integration && draft && (
              <IntegrationDetailsPanel
                draft={draft}
                onUpdate={(updates) => setDraft(prev => prev ? ({ ...prev, ...updates }) : null)}
                onTabChange={setActiveTab}
              />
            )}

            {activeTab === "profile" && integration && draft && (
              <PartnerProfileEditor
                metadata={draft.metadata ?? {}}
                templates={metaFields ?? []}
                onChange={(meta) =>
                  setDraft(prev => prev ? ({ ...prev, metadata: meta }) : prev)
                }
              />
            )}

            {activeTab === "metadata" && (
              integration && draft ? (
                <MetadataEditor
                  metadata={draft.metadata ?? {}}
                  templates={metaFields ?? []}
                  onChange={(meta) =>
                    setDraft(prev => prev ? ({ ...prev, metadata: meta }) : prev)
                  }
                  advancedAllowed={advancedAllowed}
                // onBack and breadcrumbs are no longer needed for inline rendering
                />
              ) : null
            )}
            {activeTab === "key" && integration && (
              <IntegrationKeyManager
                partnerId={integration.id}
                canIssueKey={scanReadiness.canIssueKey}
                issueBlockedReason={scanReadiness.reason}
              />
            )}
            {activeTab === "logs" && integration && (
              <AuditLogTable partnerId={integration.id} />
            )}
            {activeTab === "stats" && integration && (
              <IntegrationStats partnerId={integration.id} />
            )}
          </div>
        </div>
      </PageDetail>

      <MotionDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <MotionDialogContent className="max-w-[480px]">
          <MotionDialogHeader>
            <MotionDialogTitle>Удалить интеграцию</MotionDialogTitle>
            <MotionDialogDescription>
              Действие необратимо. Интеграция и доступ будут удалены.
            </MotionDialogDescription>
          </MotionDialogHeader>
          <div className="flex justify-end gap-2">
            <Button view="flat" onClick={() => setConfirmDeleteOpen(false)}>
              Отмена
            </Button>
            <Button
              className="bg-red-500 hover:bg-red-600 text-white"
              onClick={() => {
                setConfirmDeleteOpen(false);
                handleDelete();
              }}
              disabled={isDeleting}
            >
              {isDeleting ? "Удаление..." : "Удалить"}
            </Button>
          </div>
        </MotionDialogContent>
      </MotionDialog>
    </AccessGate >
  );
}
