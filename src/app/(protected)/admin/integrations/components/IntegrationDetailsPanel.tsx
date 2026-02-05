"use client";

import { useEffect, useMemo } from "react";
import { Select } from "@/components/rplus-ui/Select";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { Input } from "@/components/rplus-ui/Input";
import { FieldRow } from "@/components/rplus-ui/FieldRow";
import { ScanFieldItem } from "@/lib/integration/api";
import { useTranslation } from "@/components/providers/i18n-provider";

export interface IntegrationDraft {
  name: string;
  description: string;
  accessLevel: "system" | "limited";
  isDiscountPartner: boolean;
  discountPartner?: number | null;
  profileFields: string[];
  metadata?: Record<string, any>;
}

interface IntegrationDetailsPanelProps {
  draft: IntegrationDraft;
  onUpdate: (updates: Partial<IntegrationDraft>) => void;
}

export function IntegrationDetailsPanel({ draft, onUpdate }: IntegrationDetailsPanelProps) {
  const { text } = useTranslation();
  const staticScanFields = useMemo<ScanFieldItem[]>(
    () => [
      { key: "user.firstName", title: text("integrations", "scan_field_first_name"), group: "user", type: "string" },
      { key: "user.lastName", title: text("integrations", "scan_field_last_name"), group: "user", type: "string" },
      { key: "user.avatarUrl", title: text("integrations", "scan_field_avatar"), group: "user", type: "string" },
      { key: "discountUser", title: text("integrations", "scan_field_discount_user"), group: "loyalty", type: "number" },
      { key: "discountPartner", title: text("integrations", "scan_field_discount_partner"), group: "partner", type: "number" },
    ],
    [text],
  );
  const isStaticScan = draft.isDiscountPartner;

  useEffect(() => {
    if (!isStaticScan) return;
    const staticKeys = staticScanFields.map((field) => field.key);
    const normalized = new Set(draft.profileFields.map((field) => field.toLowerCase()));
    const target = new Set(staticKeys.map((field) => field.toLowerCase()));
    if (normalized.size === target.size && [...normalized].every((key) => target.has(key))) return;
    onUpdate({ profileFields: staticKeys });
  }, [isStaticScan, staticScanFields, draft.profileFields, onUpdate]);



  return (
    <div className="h-full p-8 overflow-y-auto">
      <div className="w-full max-w-3xl mx-auto space-y-8">
        <div className="space-y-1">
          <FieldRow label={text("integrations", "details_name_label")} required>
            <Input
              value={draft.name}
              onUpdate={(val) => onUpdate({ name: val })}
              placeholder={text("integrations", "details_name_placeholder")}
              size="l"
              className="w-full"
            />
          </FieldRow>
          <FieldRow label={text("integrations", "details_description")}>
            <Input
              value={draft.description}
              onUpdate={(val) => onUpdate({ description: val })}
              placeholder={text("integrations", "details_description_placeholder")}
              size="l"
              className="w-full"
            />
          </FieldRow>
        </div>

        <div className="mt-8 pt-8 border-t border-border/40 space-y-1">
          <div className="mb-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {text("integrations", "details_section_access")}
          </div>
          <FieldRow label={text("integrations", "details_access_level")} required>
            <Select
              value={draft.accessLevel}
              onChange={(value) => onUpdate({ accessLevel: value === "system" ? "system" : "limited" })}
              options={[
                { value: "limited", label: text("integrations", "details_access_limited") },
                { value: "system", label: text("integrations", "details_access_system") },
              ]}
              size="l"
              className="w-full"
            />
          </FieldRow>
          <FieldRow label={text("integrations", "details_type_label")}>
            <SwitchCard
              label={text("integrations", "details_partner_integration")}
              checked={draft.isDiscountPartner}
              onCheckedChange={(val) =>
                onUpdate({
                  isDiscountPartner: val,
                  discountPartner: val ? draft.discountPartner ?? null : null,
                })
              }
              className="w-full"
            />
          </FieldRow>

          {draft.isDiscountPartner && (
            <FieldRow label={text("integrations", "details_discount_partner_label")}>
              <Input
                value={draft.discountPartner?.toString() ?? ""}
                onUpdate={(val) => {
                  const trimmed = val.trim();
                  const parsed = trimmed === "" ? null : Number(trimmed.replace(",", "."));
                  onUpdate({ discountPartner: Number.isFinite(parsed) ? parsed : null });
                }}
                placeholder={text("integrations", "details_discount_partner_placeholder")}
                size="l"
                className="w-full"
              />
            </FieldRow>
          )}
        </div>

        <div className="space-y-4 pt-4">
          {draft.accessLevel === "system" ? (
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-6 space-y-2">
              <div className="text-blue-600 dark:text-blue-400 font-semibold text-sm">
                {text("integrations", "details_system_access_title")}
              </div>
              <p className="text-sm text-foreground/80">
                {text("integrations", "details_system_access_desc")}
              </p>
            </div>
          ) : !draft.isDiscountPartner ? (
            <div className="rounded-xl border border-border/40 bg-secondary/30 p-6 text-sm text-muted-foreground">
              {text("integrations", "details_scan_partner_only")}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
