"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button, Icon, TextInput } from "@gravity-ui/uikit";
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
import { UserEditForm } from "./UserEditForm";
import { changePassword } from "@/lib/users/api";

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
  const [passwordDraft, setPasswordDraft] = useState({ next: "", confirm: "" });
  const [passwordSaving, setPasswordSaving] = useState(false);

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
      toast.success("Данные профиля сохранены");
      await loadCustomFields();
    } finally {
      setCustomFieldsSaving(false);
    }
  }

  async function handlePasswordChange() {
    if (!user || !isRoot) return;
    const next = passwordDraft.next.trim();
    const confirm = passwordDraft.confirm.trim();
    if (!next || !confirm) {
      toast.error("Введите новый пароль");
      return;
    }
    if (next !== confirm) {
      toast.error("Пароли не совпадают");
      return;
    }
    setPasswordSaving(true);
    try {
      await changePassword(user.userId, next);
      toast.success("Пароль обновлён");
      setPasswordDraft({ next: "", confirm: "" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Не удалось изменить пароль");
    } finally {
      setPasswordSaving(false);
    }
  }

  if (!user) return null;

  return (
    <AccessGate capability={Permissions.HR_PROFILE_VIEW} fallback={<LockCard />}>
      <div className="h-full flex flex-col">
        <div className="flex-none px-6 py-5 border-b border-border/40 flex items-center justify-between bg-background">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-foreground">Личное дело</h3>
            <p className="text-[13px] text-muted-foreground mt-1">
              Единый профиль сотрудника и документы.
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
          {isRoot && (
            <div className="mb-10 space-y-6">
              <UserEditForm user={user} canManageUsers={true} isViewingSelf={false} />
              <div className="rounded-[16px] border border-border/50 bg-muted/20 px-6 py-6 shadow-sm">
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
                  Сброс пароля (Auth)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[720px]">
                  <TextInput
                    size="l"
                    view="normal"
                    type="password"
                    value={passwordDraft.next}
                    onUpdate={(v) => setPasswordDraft((p) => ({ ...p, next: v }))}
                    placeholder="Новый пароль"
                  />
                  <TextInput
                    size="l"
                    view="normal"
                    type="password"
                    value={passwordDraft.confirm}
                    onUpdate={(v) => setPasswordDraft((p) => ({ ...p, confirm: v }))}
                    placeholder="Повторите пароль"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <Button view="action" size="l" onClick={handlePasswordChange} loading={passwordSaving}>
                    Сменить пароль
                  </Button>
                </div>
              </div>
            </div>
          )}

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

