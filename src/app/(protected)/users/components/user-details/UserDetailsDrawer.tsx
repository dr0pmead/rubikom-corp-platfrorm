"use client";

import * as Dialog from "@radix-ui/react-dialog";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button, Icon, Select, Switch, TextInput } from "@gravity-ui/uikit";
import { Magnifier, TrashBin } from "@gravity-ui/icons";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader } from "@/components/ui/loader";
import type { UserListItem } from "../UsersTable/types";
import { getHrProfile, upsertHrProfile, type HrProfileResult } from "@/lib/hr/api";
import {
  addUserRole,
  blockUser,
  getAllRoles,
  getAuthUserInfo,
  getUserPermissions,
  getUserRoles,
  removeUserRole,
  unblockUser,
  type AccessUserRoleAssignment,
  type EffectivePermissionsResponse,
  type GatewayAuthUserInfo,
  type RoleItem,
} from "@/lib/users/api";

type DrawerTab = "overview" | "access" | "hr";

function asDrawerTab(value: string): DrawerTab | null {
  if (value === "overview" || value === "access" || value === "hr") return value;
  return null;
}

function fullName(u: UserListItem) {
  return [u.lastName, u.firstName, u.middleName].filter(Boolean).join(" ").trim() || u.login || "—";
}

function shortId(id: string): string {
  const v = (id ?? "").trim();
  if (!v) return "—";
  if (v.length <= 12) return v;
  return `${v.slice(0, 8)}…${v.slice(-4)}`;
}

function isIsoDate(value: string): boolean {
  const v = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const dt = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(dt.getTime());
}

export function UserDetailsDrawer({
  open,
  user,
  onOpenChange,
}: {
  open: boolean;
  user: UserListItem | null;
  onOpenChange: (open: boolean) => void;
}) {
  const userId = user?.userId ?? "";

  const [tab, setTab] = useState<DrawerTab>("overview");

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [auth, setAuth] = useState<GatewayAuthUserInfo | null>(null);
  const [access, setAccess] = useState<EffectivePermissionsResponse | null>(null);
  const [roles, setRoles] = useState<AccessUserRoleAssignment[] | null>(null);
  const [availableRoles, setAvailableRoles] = useState<RoleItem[] | null>(null);
  const [roleToAdd, setRoleToAdd] = useState<string[]>([]);

  const [hr, setHr] = useState<HrProfileResult | null>(null);
  const [hrIin, setHrIin] = useState("");
  const [hrBirthDate, setHrBirthDate] = useState("");
  const [hrHireDate, setHrHireDate] = useState("");
  const [hrSaving, setHrSaving] = useState(false);

  const [permissionQuery, setPermissionQuery] = useState("");

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open || !userId) {
      setTab("overview");
      setAuth(null);
      setAccess(null);
      setRoles(null);
      setAvailableRoles(null);
      setRoleToAdd([]);
      setHr(null);
      setHrIin("");
      setHrBirthDate("");
      setHrHireDate("");
      setHrSaving(false);
      setPermissionQuery("");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);

    Promise.all([
      getAuthUserInfo(userId, controller.signal).catch(() => null),
      getUserPermissions(userId, undefined, controller.signal).catch(() => null),
      getUserRoles(userId, controller.signal).catch(() => null),
      getAllRoles(controller.signal).catch(() => [] as RoleItem[]),
      getHrProfile(userId, controller.signal).catch(() => ({ status: "error", message: "Request failed" } as HrProfileResult)),
    ])
      .then(([authData, accessData, rolesData, allRoles, hrData]) => {
        if (controller.signal.aborted) return;
        setAuth(authData);
        setAccess(accessData);
        setRoles(rolesData);
        setAvailableRoles(allRoles);
        setHr(hrData);

        if (hrData?.status === "ok") {
          setHrIin(hrData.profile.iin ?? "");
          setHrBirthDate(hrData.profile.birthDate ?? "");
          setHrHireDate(hrData.profile.hireDate ?? "");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [open, userId]);

  const permissions = useMemo(() => access?.permissions ?? [], [access]);
  const isRoot = permissions.includes("*");
  const canEditHr = useMemo(() => isRoot || permissions.includes("hr.profile.edit"), [isRoot, permissions]);
  const canManageRoles = useMemo(() => isRoot || permissions.includes("access.user_roles.manage"), [isRoot, permissions]);

  const filteredPermissions = useMemo(() => {
    const q = permissionQuery.trim().toLowerCase();
    const list = [...permissions].sort((a, b) => a.localeCompare(b));
    if (!q) return list;
    return list.filter((p) => p.toLowerCase().includes(q));
  }, [permissions, permissionQuery]);

  const roleOptions = useMemo(() => {
    const list = availableRoles ?? [];
    return list.map((r) => ({
      value: r.code,
      content: r.name ? `${r.name} (${r.code})` : r.code,
    }));
  }, [availableRoles]);

  const refreshRoles = async () => {
    try {
      const updated = await getUserRoles(userId);
      setRoles(updated);
    } catch {
      // ignore
    }
  };

  const refreshHr = async () => {
    try {
      const updated = await getHrProfile(userId);
      setHr(updated);
      if (updated.status === "ok") {
        setHrIin(updated.profile.iin ?? "");
        setHrBirthDate(updated.profile.birthDate ?? "");
        setHrHireDate(updated.profile.hireDate ?? "");
      }
    } catch {
      // ignore
    }
  };

  const handleBlockToggle = async (checked: boolean) => {
    if (!userId) return;
    setActionLoading(true);
    try {
      if (checked) {
        await unblockUser(userId);
        toast.success("Пользователь разблокирован");
      } else {
        await blockUser(userId);
        toast.success("Пользователь заблокирован");
      }
      const updated = await getAuthUserInfo(userId);
      setAuth(updated);
    } catch {
      toast.error("Не удалось изменить статус");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyPermissions = async () => {
    const value = filteredPermissions.join("\n");
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Права скопированы");
    } catch {
      toast.error("Не удалось скопировать");
    }
  };

  const handleAddRole = async () => {
    const code = roleToAdd[0];
    if (!userId || !code) return;
    try {
      await addUserRole(userId, code);
      toast.success("Роль назначена");
      setRoleToAdd([]);
      await refreshRoles();
    } catch {
      toast.error("Не удалось назначить роль");
    }
  };

  const handleRemoveRole = async (r: AccessUserRoleAssignment) => {
    if (!userId) return;
    try {
      await removeUserRole(userId, r.roleCode, { tenantId: r.tenantId, nodeId: r.nodeId });
      toast.success("Роль снята");
      await refreshRoles();
    } catch {
      toast.error("Не удалось снять роль");
    }
  };

  const handleSaveHr = async () => {
    if (!userId || !user) return;

    const iin = hrIin.trim();
    const birthDate = hrBirthDate.trim();
    const hireDate = hrHireDate.trim();

    if (!/^\d{12}$/.test(iin)) {
      toast.error("ИИН должен содержать 12 цифр");
      return;
    }
    if (!isIsoDate(birthDate) || !isIsoDate(hireDate)) {
      toast.error("Дата должна быть в формате YYYY-MM-DD");
      return;
    }

    setHrSaving(true);
    try {
      const res = await upsertHrProfile(userId, {
        iin,
        firstName: user.firstName,
        lastName: user.lastName,
        middleName: user.middleName ?? null,
        birthDate,
        hireDate,
        status: "Active",
      });
      if (!res.ok) {
        toast.error(`HR: ${res.error}`);
        return;
      }
      toast.success("HR-профиль сохранён");
      await refreshHr();
    } finally {
      setHrSaving(false);
    }
  };

  const hrProfile = hr?.status === "ok" ? hr.profile : null;
  const isBlocked = !!auth?.isBlocked;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-[1000]" />
        <Dialog.Content className="fixed right-0 top-0 h-full w-full sm:w-[760px] bg-background border-l border-border z-[1001] flex flex-col">
          <Dialog.Description className="sr-only">Карточка пользователя: основные данные, доступ и HR-профиль.</Dialog.Description>

          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <Dialog.Title className="text-[16px] font-semibold truncate">{user ? fullName(user) : "Пользователь"}</Dialog.Title>
                {isBlocked ? <Badge variant="destructive">Заблокирован</Badge> : <Badge variant="success">Активен</Badge>}
                {isRoot ? (
                  <Badge variant="outline" className="border-emerald-500 text-emerald-500">
                    ROOT
                  </Badge>
                ) : null}
              </div>
              <div className="text-[12px] text-foreground/60 truncate">
                {auth?.login ? <span className="mr-2 font-mono">{auth.login}</span> : null}
                {auth?.email ? <span className="mr-2">{auth.email}</span> : null}
                {userId ? <span className="font-mono text-foreground/40">ID: {shortId(userId)}</span> : null}
              </div>
            </div>

            <Dialog.Close asChild>
              <button className="p-2 rounded-md hover:bg-foreground/5" aria-label="Close" type="button">
                <X className="w-5 h-5" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-6">
            {loading ? (
              <div className="h-[320px] flex items-center justify-center">
                <Loader size="lg" />
              </div>
            ) : (
              <Tabs
                value={tab}
                onValueChange={(v) => {
                  const next = asDrawerTab(v);
                  if (next) setTab(next);
                }}
                className="w-full"
              >
                <TabsList className="mb-4">
                  <TabsTrigger value="overview">Общее</TabsTrigger>
                  <TabsTrigger value="access">Доступ</TabsTrigger>
                  <TabsTrigger value="hr">HR</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6 mt-0">
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Статус</CardTitle>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        {isBlocked ? "Доступ пользователя заблокирован" : "Пользователь активен"}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">{isBlocked ? "Заблокирован" : "Активен"}</span>
                        <Switch
                          size="l"
                          disabled={actionLoading || !auth}
                          checked={!isBlocked}
                          onUpdate={handleBlockToggle}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Учётная запись</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Логин</div>
                        <div className="font-mono">{auth?.login || "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Email</div>
                        <div className="truncate">{auth?.email || "—"}</div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="access" className="space-y-6 mt-0">
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Роли</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {!canManageRoles ? (
                        <div className="text-muted-foreground">
                          Для управления ролями нужны права <span className="font-mono">access.user_roles.manage</span>.
                        </div>
                      ) : null}

                      {canManageRoles ? (
                        <div className="flex items-end gap-3">
                          <div className="min-w-[320px]">
                            <div className="text-xs text-muted-foreground mb-1">Добавить роль</div>
                            <Select
                              value={roleToAdd}
                              onUpdate={setRoleToAdd}
                              size="l"
                              width="max"
                              placeholder="Выберите роль"
                              options={roleOptions}
                              disabled={!availableRoles || roleOptions.length === 0}
                            />
                          </div>
                          <Button view="action" size="l" disabled={!roleToAdd[0]} onClick={handleAddRole}>
                            Назначить
                          </Button>
                        </div>
                      ) : null}

                      {!roles ? (
                        <div className="text-muted-foreground">Загрузка…</div>
                      ) : roles.length === 0 ? (
                        <div className="text-muted-foreground">Роли не назначены.</div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {roles.map((r, idx) => (
                            <div key={`${r.roleCode}:${idx}`} className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-medium truncate">{r.roleName || r.roleCode}</div>
                                <div className="text-[12px] text-muted-foreground font-mono truncate">
                                  {r.tenantId} · {r.nodeId}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <Badge variant="secondary" className="font-mono">
                                  {r.roleCode}
                                </Badge>
                                {canManageRoles ? (
                                  <Button view="flat-danger" size="s" title="Снять роль" onClick={() => handleRemoveRole(r)}>
                                    <Icon data={TrashBin} size={14} />
                                  </Button>
                                ) : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Права</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm text-muted-foreground">
                          {isRoot ? (
                            <span className="text-emerald-500 font-semibold">ROOT: разрешено всё</span>
                          ) : (
                            <>
                              Загружено: <span className="font-semibold">{permissions.length}</span>
                            </>
                          )}
                        </div>
                        <Button view="outlined" size="m" disabled={filteredPermissions.length === 0} onClick={handleCopyPermissions}>
                          Копировать
                        </Button>
                      </div>

                      <div className="max-w-[420px]">
                        <TextInput
                          size="m"
                          hasClear
                          value={permissionQuery}
                          onUpdate={setPermissionQuery}
                          placeholder="Поиск по правам…"
                          startContent={<Icon data={Magnifier} className="text-foreground/50 ml-1" />}
                        />
                      </div>

                      {filteredPermissions.length === 0 ? (
                        <div className="text-sm text-muted-foreground">Нет прав (или они ещё не синхронизированы).</div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {filteredPermissions.map((p) => (
                            <Badge key={p} variant="secondary" className="font-mono">
                              {p}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="hr" className="space-y-6 mt-0">
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Профиль</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {hr?.status === "forbidden" ? (
                        <div className="text-muted-foreground">HR профиль недоступен (нет прав).</div>
                      ) : hr?.status === "error" ? (
                        <div className="text-muted-foreground">HR: {hr.message}</div>
                      ) : hr?.status === "missing" ? (
                        <div className="space-y-3">
                          <div className="text-muted-foreground">HR профиль не найден.</div>
                          <div className="text-xs text-muted-foreground">
                            Если профиль создаётся асинхронно, подождите и обновите. Если нет — можно создать вручную (при наличии прав).
                          </div>
                        </div>
                      ) : null}

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <TextInput
                          value={hrIin}
                          onUpdate={setHrIin}
                          size="l"
                          placeholder="ИИН (12 цифр)"
                          disabled={!canEditHr || hrSaving}
                          validationState={hrIin.length === 0 ? undefined : /^\d{12}$/.test(hrIin.trim()) ? "valid" : "invalid"}
                        />
                        <TextInput
                          value={hrBirthDate}
                          onUpdate={setHrBirthDate}
                          size="l"
                          placeholder="Дата рождения (YYYY-MM-DD)"
                          disabled={!canEditHr || hrSaving}
                          validationState={hrBirthDate.length === 0 ? undefined : isIsoDate(hrBirthDate) ? "valid" : "invalid"}
                        />
                        <TextInput
                          value={hrHireDate}
                          onUpdate={setHrHireDate}
                          size="l"
                          placeholder="Дата приёма (YYYY-MM-DD)"
                          disabled={!canEditHr || hrSaving}
                          validationState={hrHireDate.length === 0 ? undefined : isIsoDate(hrHireDate) ? "valid" : "invalid"}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-xs text-muted-foreground">
                          {hrProfile?.updatedAt ? <span>Обновлён: {new Date(hrProfile.updatedAt).toLocaleString()}</span> : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button view="outlined" size="m" onClick={refreshHr} disabled={hrSaving}>
                            Обновить
                          </Button>
                          <Button view="action" size="m" onClick={handleSaveHr} disabled={!canEditHr || hrSaving}>
                            Сохранить
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
