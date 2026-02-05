"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageCreate } from "@/components/rplus-ui/crud/PageCreate";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Select } from "@/components/rplus-ui/Select";
import { Input } from "@/components/rplus-ui/Input";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { useIntegrations } from "../hooks/useIntegrations";
import { IntegrationDraft } from "../components/IntegrationDetailsPanel";
import { useTranslation } from "@/components/providers/i18n-provider";

export default function CreateIntegrationPage() {
  const router = useRouter();
  const { createIntegration, reload: reloadIntegrations } = useIntegrations();
  const { text } = useTranslation();

  const [draft, setDraft] = useState<IntegrationDraft>({
    name: "",
    description: "",
    accessLevel: "limited",
    isDiscountPartner: false,
    discountPartner: null,
    profileFields: [],
  });
  const [environment, setEnvironment] = useState<"Live" | "Test">("Live");
  const [createKey, setCreateKey] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!draft.name.trim()) {
      toast.error(text("integrations", "error_name_required"));
      return;
    }
    if (draft.isDiscountPartner && (draft.discountPartner === null || draft.discountPartner === undefined)) {
      toast.error(text("integrations", "details_discount_partner_required"));
      return;
    }

    setIsSaving(true);
    try {
      const createResult = await createIntegration({
        name: draft.name.trim(),
        description: draft.description.trim() || undefined,
        environment,
        isDiscountPartner: draft.isDiscountPartner,
        discountPartner: draft.isDiscountPartner ? draft.discountPartner ?? null : null,
        accessLevel: draft.accessLevel,
        createKey,
      });

      if (!createResult.ok || !createResult.id) {
        toast.error(createResult.error ?? text("common", "error_save"));
        setIsSaving(false);
        return;
      }

      await reloadIntegrations();
      toast.success(text("integrations", "create_success"));
      router.push(`/admin/integrations/${createResult.id}`);
    } catch (e) {
      console.error(e);
      toast.error(text("common", "error_save"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_MANAGE]}>
      <PageCreate
        title={text("integrations", "create_new")}
        backUrl="/admin/integrations"
        breadcrumbs={[
          { text: text("common", "admin"), action: () => router.push("/admin") },
          { text: text("integrations", "title"), action: () => router.push("/admin/integrations") },
          { text: text("integrations", "create_new"), current: true },
        ]}
        onSave={handleSave}
        isSaving={isSaving}
      >
        <div className="p-6">
          <div className="space-y-6 max-w-2xl">
            <FormRow label={text("integrations", "details_name_label")} required>
              <Input
                value={draft.name}
                onUpdate={(v) => setDraft((prev) => ({ ...prev, name: v }))}
                placeholder={text("integrations", "details_name_placeholder")}
              />
            </FormRow>

            <FormRow label={text("integrations", "create_environment_label")} description={text("integrations", "create_environment_desc")}>
              <Select
                value={environment}
                onValueChange={(v) => setEnvironment(v as "Live" | "Test")}
                options={[
                  { value: "Live", label: text("integrations", "create_environment_live") },
                  { value: "Test", label: text("integrations", "create_environment_test") },
                ]}
              />
            </FormRow>

            <FormRow label={text("integrations", "details_access_level")}>
              <Select
                value={draft.accessLevel}
                onValueChange={(v) => setDraft((prev) => ({ ...prev, accessLevel: v as "system" | "limited" }))}
                options={[
                  { value: "limited", label: text("integrations", "details_access_limited") },
                  { value: "system", label: text("integrations", "details_access_system") },
                ]}
              />
            </FormRow>

            <FormRow label={text("integrations", "details_type_label")} description={text("integrations", "details_scan_fixed_desc")}>
              <SwitchCard
                label={text("integrations", "details_partner_integration")}
                checked={draft.isDiscountPartner}
                onCheckedChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    isDiscountPartner: v,
                    discountPartner: v ? prev.discountPartner ?? null : null,
                  }))
                }
              />
            </FormRow>

            {draft.isDiscountPartner && (
              <FormRow label={text("integrations", "details_discount_partner_label")} description={text("integrations", "details_discount_partner_desc")}>
                <Input
                  value={draft.discountPartner?.toString() ?? ""}
                  onUpdate={(val) => {
                    const trimmed = val.trim();
                    const parsed = trimmed === "" ? null : Number(trimmed.replace(",", "."));
                    setDraft((prev) => ({ ...prev, discountPartner: Number.isFinite(parsed) ? parsed : null }));
                  }}
                  placeholder={text("integrations", "details_discount_partner_placeholder")}
                />
              </FormRow>
            )}

            <FormRow label={text("integrations", "details_description")}>
              <Input
                value={draft.description}
                onUpdate={(v) => setDraft((prev) => ({ ...prev, description: v }))}
                placeholder={text("integrations", "details_description_placeholder")}
              />
            </FormRow>

            <div className="h-px bg-border/50 my-6" />

            <h4 className="text-sm font-medium mb-4 text-muted-foreground uppercase tracking-wider">
              {text("integrations", "create_api_key_title")}
            </h4>

            <FormRow label={text("integrations", "create_generate_key_label")}>
              <SwitchCard
                label={text("integrations", "create_generate_key_label")}
                description={text("integrations", "create_generate_key_desc")}
                checked={createKey}
                onCheckedChange={setCreateKey}
              />
            </FormRow>
          </div>
        </div>
      </PageCreate>
    </AccessGate>
  );
}
