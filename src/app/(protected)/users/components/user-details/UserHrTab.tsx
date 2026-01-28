"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button, Icon } from "@gravity-ui/uikit";
import { ArrowRotateRight } from "@gravity-ui/icons";
import type { UserListItem } from "../UsersTable/types";
import { useAuthStore } from "@/lib/auth/store";
import { usePermission } from "@/hooks/usePermission";
import { toast } from "sonner";
import { getHrUserCustomFields, type HrCustomFieldDefinition, upsertHrUserCustomFields } from "@/lib/hr/api";
import { LockCard } from "./LockCard";
import { HrCustomFieldsSection } from "./HrCustomFieldsSection";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";

export function UserHrTab({
  open,
  active,
  user,
}: {
  open: boolean;
  active: boolean;
  user: UserListItem | null;
}) {
  const { check } = usePermission();
  const viewerPermissions = useAuthStore((s) => s.permissions);
  const isRoot = viewerPermissions.includes("*");

  const canViewHr = isRoot || check(Permissions.HR_PROFILE_VIEW);
  const canEditHr = isRoot || check(Permissions.HR_PROFILE_EDIT);

  const hrAbortRef = useRef<AbortController | null>(null);
  const [customFieldDefs, setCustomFieldDefs] = useState<HrCustomFieldDefinition[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, unknown>>({});
  const [customFieldsSaving, setCustomFieldsSaving] = useState(false);

  async function loadCustomFields(signal?: AbortSignal) {
    if (!user || !canViewHr) return;
    try {
      const res = await getHrUserCustomFields(user.userId);
      if (signal?.aborted) return;

      setCustomFieldDefs(res.definitions || []);

      const parsed: Record<string, unknown> = {};
      Object.entries(res.values || {}).forEach(([key, raw]) => {
        if (typeof raw !== "string") {
          parsed[key] = raw;
          return;
        }
        try {
          parsed[key] = JSON.parse(raw);
        } catch {
          parsed[key] = raw;
        }
      });
      setCustomFieldValues(parsed);
    } catch (e) {
      if (signal?.aborted) return;
      console.error(e);
    }
  }

  useEffect(() => {
    if (!open || !user || !active || !canViewHr) return;

    hrAbortRef.current?.abort("New Request");
    const controller = new AbortController();
    hrAbortRef.current = controller;

    void loadCustomFields(controller.signal);
    return () => controller.abort("Unmounted");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, user?.userId, canViewHr]);

  async function handleSaveCustomFields() {
    if (!user || !canEditHr) return;
    setCustomFieldsSaving(true);
    try {
      const items = Object.entries(customFieldValues).map(([fieldKey, value]) => ({
        fieldKey,
        value,
      }));
      const res = await upsertHrUserCustomFields(user.userId, items);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Дополнительные поля сохранены");
      await loadCustomFields();
    } finally {
      setCustomFieldsSaving(false);
    }
  }

  if (!user) return null;

  return (
    <AccessGate capability={Permissions.HR_PROFILE_VIEW} fallback={<LockCard />}>
      <div className="h-full flex flex-col">
        <div className="flex-none px-6 py-5 border-b border-border/40 flex items-center justify-between bg-background">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-foreground">HR профиль</h3>
            <p className="text-[13px] text-muted-foreground mt-1">
              Поля задаются в реестре HR. Здесь отображается заполнение для сотрудника.
            </p>
          </div>
          <Button
            view="flat"
            size="l"
            onClick={() => void loadCustomFields()}
            className="text-muted-foreground hover:text-foreground"
            title="Обновить"
          >
            <Icon data={ArrowRotateRight} size={18} />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          <HrCustomFieldsSection
            userId={user.userId}
            definitions={customFieldDefs}
            values={customFieldValues}
            setValues={setCustomFieldValues}
            canEdit={canEditHr}
            onSave={handleSaveCustomFields}
            saveLoading={customFieldsSaving}
          />
        </div>
      </div>
    </AccessGate>
  );
}

