"use client";

import { useMemo, useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { Icon } from "@gravity-ui/uikit";
import { Power, TrashBin } from "@gravity-ui/icons";
import { cn } from "@/lib/utils";

import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { Button } from "@/components/rplus-ui/Button";
import { PageEdit } from "@/components/rplus-ui/crud/PageEdit";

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
import { requestIntegrationKey, updateIntegrationPartner } from "@/lib/integration/api";
import { useTranslation } from "@/components/providers/i18n-provider";

export default function IntegrationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { integrations, isLoading, setIntegrationActive, removeIntegration, reload } = useIntegrationsContext();
  const integrationId = String(params?.id ?? "");
  const { text } = useTranslation();

  const integration = useMemo(
    () => integrations.find((item) => item.id === integrationId) ?? null,
    [integrations, integrationId],
  );

  // ... (State variables same as before)
  const [draft, setDraft] = useState<IntegrationDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [activeTab, setActiveTab] = useState("overview");

  const [isTogglingAccess, setIsTogglingAccess] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);


  useEffect(() => {
    if (integration) {
      setDraft({
        name: integration.title,
        description: integration.description ?? "",
        accessLevel: integration.accessLevel ?? "limited",
        isDiscountPartner: Boolean(integration.isDiscountPartner),
        discountPartner: integration.discountPartner ?? null,
        profileFields: integration.profileFields ?? [],
        metadata: integration.metadata ?? {},
      });
    }
  }, [integration]);

  const isDirty = useMemo(() => {
    if (!integration || !draft) return false;
    if (draft.name.trim() !== integration.title) return true;
    if (draft.description.trim() !== (integration.description ?? "")) return true;
    if (draft.accessLevel !== (integration.accessLevel ?? "limited")) return true;
    if (draft.isDiscountPartner !== Boolean(integration.isDiscountPartner)) return true;
    if ((draft.discountPartner ?? null) !== (integration.discountPartner ?? null)) return true;

    return false;
  }, [draft, integration]);

  const isDiscountMissing = useMemo(() => {
    if (!draft) return false;
    if (!draft.isDiscountPartner) return false;
    return draft.discountPartner === null || draft.discountPartner === undefined;
  }, [draft]);

  const scanReadiness = useMemo(() => {
    if (!draft) return { canIssueKey: false, reason: text("integrations", "not_found_desc") };
    if (!draft.isDiscountPartner) {
      return { canIssueKey: true, reason: "" };
    }
    if (draft.discountPartner === null || draft.discountPartner === undefined) {
      return {
        canIssueKey: false,
        reason: text("integrations", "details_discount_partner_required"),
      };
    }
    return { canIssueKey: true, reason: "" };
  }, [draft, text]);


  const handleToggleAccess = async () => {
    if (!integration) return;
    const next = !integration.isActive;
    setIsTogglingAccess(true);
    const result = await setIntegrationActive(integration.id, next);
    setIsTogglingAccess(false);
    if (!result.ok) {
      toast.error(result.error ?? text("common", "error_update"));
      return;
    }
    toast.success(next ? text("integrations", "enable") : text("integrations", "disable"));
  };

  const handleDelete = async () => {
    if (!integration) return;
    setIsDeleting(true);
    const result = await removeIntegration(integration.id);
    setIsDeleting(false);
    if (!result.ok) {
      toast.error(result.error ?? text("common", "error_delete"));
      return;
    }
    toast.success(text("integrations", "delete_success"));
    router.push("/admin/integrations");
  };

  const handleSave = async () => {
    if (!integration || !draft) return;
    if (isDiscountMissing) {
      toast.error(text("integrations", "details_discount_partner_required"));
      return;
    }
    if (!isDirty) {
      toast.message(text("common", "no_changes") || "No changes to save.");
      return;
    }

    setIsSaving(true);

    const result = await updateIntegrationPartner(integration.id, {
      name: draft.name,
      description: draft.description || null,
      accessLevel: draft.accessLevel,
      isDiscountPartner: draft.isDiscountPartner,
      discountPartner: draft.discountPartner ?? null,
    });

    setIsSaving(false);

    if (!result.ok) {
      toast.error(result.error ?? text("common", "error_save"));
      return;
    }
    toast.success(text("integrations", "save_success"));
    await reload();
  };

  if (!integration && !isLoading) {
    return (
      <EmptyState
        title={text("integrations", "not_found_title")}
        description={text("integrations", "not_found_desc")}
        action={
          <Button view="flat" onClick={() => router.push("/admin/integrations")}>
            {text("common", "back")}
          </Button>
        }
      />
    );
  }

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageEdit
        title={integration?.title ?? text("integrations", "details_title")}
        isLoading={isLoading}
        backUrl="/admin/integrations"
        breadcrumbs={[
          { text: text("common", "admin"), action: () => router.push("/admin") },
          { text: text("integrations", "title"), action: () => router.push("/admin/integrations") },
          { text: integration?.title ?? text("common", "loading"), current: true },
        ]}
        onSave={handleSave}
        isSaving={isSaving}
        isSaveDisabled={isSaving || !isDirty}
        onDelete={() => setConfirmDeleteOpen(true)}
        isDeleting={isDeleting}
        actions={
          (integration && draft && activeTab !== "key" && activeTab !== "logs" && activeTab !== "stats") && (
            <>
              <Button
                size="l"
                view="normal"
                onClick={handleToggleAccess}
                disabled={isTogglingAccess}
              >
                <Icon data={Power} size={16} />
                <span className="ml-2">{integration.isActive ? text("integrations", "disable") : text("integrations", "enable")}</span>
              </Button>
              <div className="w-px h-6 bg-border/50 mx-2" />
            </>
          )
        }
      >
        <div className="flex flex-col h-full">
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
              {text("integrations", "tab_settings")}
            </button>

            <button
              onClick={() => setActiveTab("key")}
              className={cn(
                "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                activeTab === "key"
                  ? "border-brand-500 text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground/80"
              )}
            >
              {text("integrations", "tab_keys")}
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
              {text("integrations", "tab_logs")}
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
              {text("integrations", "tab_stats")}
            </button>
          </div>

          <div className="flex-1 overflow-hidden relative">
            {activeTab === "overview" && integration && draft && (
              <IntegrationDetailsPanel
                draft={draft}
                onUpdate={(updates) => setDraft(prev => prev ? ({ ...prev, ...updates }) : null)}
              />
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
      </PageEdit>

      <MotionDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <MotionDialogContent className="max-w-[480px]">
          <MotionDialogHeader>
            <MotionDialogTitle>{text("integrations", "delete_confirm_title")}</MotionDialogTitle>
            <MotionDialogDescription>
              {text("integrations", "delete_confirm_desc")}
            </MotionDialogDescription>
          </MotionDialogHeader>
          <div className="flex justify-end gap-2">
            <Button view="flat" onClick={() => setConfirmDeleteOpen(false)}>
              {text("common", "cancel")}
            </Button>
            <Button
              className="bg-red-500 hover:bg-red-600 text-white"
              onClick={() => {
                setConfirmDeleteOpen(false);
                handleDelete();
              }}
              disabled={isDeleting}
            >
              {isDeleting ? text("common", "deleting") : text("common", "delete")}
            </Button>
          </div>
        </MotionDialogContent>
      </MotionDialog>
    </AccessGate >
  );
}
