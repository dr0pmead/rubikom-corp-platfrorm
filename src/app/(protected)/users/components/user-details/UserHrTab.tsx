"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button, Icon, TextInput } from "@gravity-ui/uikit";
import { ArrowRotateRight } from "@gravity-ui/icons";
import type { UserListItem } from "../UsersTable/types";
import { useAuthStore } from "@/lib/auth/store";
import { usePermission } from "@/hooks/usePermission";
import { toast } from "@/lib/toast";
import {
  getHrProfile,
  getHrUserCustomFields,
  type HrCustomFieldDefinition,
  upsertHrProfile,
  upsertHrUserCustomFields,
} from "@/lib/hr/api";
import { LockCard } from "./LockCard";
import { FieldProfileSection } from "@/components/fields/FieldProfileSection";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { changePassword, updateUser } from "@/lib/users/api";
import { parseHrFieldOptions } from "@/lib/hr/fieldOptions";
import type { UpsertHrProfileRequest } from "@/lib/hr/api/types";
import type { UpdateUserRequest } from "@/lib/users/api/types";
import {
  MotionDialog,
  MotionDialogContent,
  MotionDialogDescription,
  MotionDialogHeader,
  MotionDialogTitle,
} from "@/components/ui/motion-dialog";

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
  const [passwordOpen, setPasswordOpen] = useState(false);

  function getNestedValue(obj: unknown, path?: string) {
    if (!obj || !path) return undefined;
    return path.split(".").reduce((acc: any, key) => (acc == null ? undefined : acc[key]), obj as any);
  }

  function isHrProfileTarget(target?: string | null) {
    if (!target) return false;
    const normalized = target.toLowerCase();
    return normalized === "hr.profile" || normalized === "profile" || normalized === "hrprofile";
  }

  function isUserAccountTarget(target?: string | null) {
    if (!target) return false;
    const normalized = target.toLowerCase();
    return normalized === "users.account" || normalized === "users.create" || normalized === "users.update" || normalized === "users";
  }

  function getUserAccountValue(path?: string) {
    if (!path || !user) return undefined;
    return getNestedValue(user, path);
  }

  function setNestedValue(target: Record<string, any>, path: string, value: unknown) {
    const parts = path.split(".").filter(Boolean);
    if (parts.length === 0) return;
    let cursor: Record<string, any> = target;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const key = parts[i];
      cursor[key] ??= {};
      cursor = cursor[key];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  async function loadCustomFields(signal?: AbortSignal) {
    if (!user || !canViewHr) return;
    try {
      const [profileRes, fieldsRes] = await Promise.all([
        getHrProfile(user.userId, signal),
        getHrUserCustomFields(user.userId),
      ]);
      if (signal?.aborted) return;

      const definitions = fieldsRes.definitions || [];
      setCustomFieldDefs(definitions);

      const parsed: Record<string, unknown> = {};
      Object.entries(fieldsRes.values || {}).forEach(([key, raw]) => {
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
      if (profileRes.status === "ok") {
        const profile = profileRes.profile;
        for (const def of definitions) {
          const options = parseHrFieldOptions(def.optionsJson);
          const binding = options.systemBinding;
          if (!binding || !binding.target) continue;
          if (isHrProfileTarget(binding.target)) {
            const value = getNestedValue(profile, binding.path || "");
            if (value !== undefined) parsed[def.key] = value;
            continue;
          }
          if (isUserAccountTarget(binding.target)) {
            const value = getUserAccountValue(binding.path);
            if (value !== undefined) parsed[def.key] = value;
          }
        }

        if (profile.photoFileId) {
          parsed.photo = profile.photoFileId;
        }
      }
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

  async function handleSaveCustomFields(items: { fieldKey: string; value: unknown }[]) {
    if (!user || !canEditHr) return;
    setCustomFieldsSaving(true);
    try {
      const profilePatch: UpsertHrProfileRequest = {};
      const userPatch: UpdateUserRequest = {};
      const customItems: { fieldKey: string; value: unknown }[] = [];

      for (const item of items) {
        const definition = customFieldDefs.find((def) => def.key === item.fieldKey);
        if (!definition) {
          customItems.push(item);
          continue;
        }
        const options = parseHrFieldOptions(definition.optionsJson);
        const binding = options.systemBinding;
        const target = binding?.target?.toLowerCase();
        if (binding?.path && isHrProfileTarget(binding.target)) {
          setNestedValue(profilePatch as Record<string, any>, binding.path, item.value);
          continue;
        }
        if (binding?.path && isUserAccountTarget(binding.target)) {
          setNestedValue(userPatch as Record<string, any>, binding.path, item.value);
          continue;
        }
        customItems.push(item);
      }

      if (Object.keys(userPatch).length > 0) {
        await updateUser(user.userId, userPatch);
      }

      if (Object.keys(profilePatch).length > 0) {
        const profileRes = await upsertHrProfile(user.userId, profilePatch);
        if (!profileRes.ok) {
          toast.error(profileRes.error);
          return;
        }
      }

      if (customItems.length > 0) {
        const res = await upsertHrUserCustomFields(user.userId, customItems);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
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
          <div className="flex items-center gap-2">
            {isRoot && (
              <Button view="outlined" size="l" onClick={() => setPasswordOpen(true)}>
                Сменить пароль
              </Button>
            )}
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
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          <FieldProfileSection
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

      <MotionDialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <MotionDialogContent className="max-w-[520px] flex flex-col p-0 rounded-2xl bg-background border border-border shadow-2xl overflow-hidden outline-none">
          <div className="px-6 py-5 border-b border-border/50">
            <MotionDialogHeader className="space-y-1">
              <MotionDialogTitle className="text-xl font-bold tracking-tight">Смена пароля</MotionDialogTitle>
              <MotionDialogDescription className="text-sm text-muted-foreground/80">
                Пароль меняется напрямую в Auth и применяется сразу.
              </MotionDialogDescription>
            </MotionDialogHeader>
          </div>
          <div className="px-6 py-6 space-y-4">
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
          <div className="px-6 py-4 border-t border-border/50 flex items-center justify-end gap-2">
            <Button view="flat" size="l" onClick={() => setPasswordOpen(false)}>
              Отмена
            </Button>
            <Button view="action" size="l" onClick={handlePasswordChange} loading={passwordSaving}>
              Обновить пароль
            </Button>
          </div>
        </MotionDialogContent>
      </MotionDialog>
    </AccessGate>
  );
}

