"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { UserListItem } from "../UsersTable/types";
import { useAuthStore } from "@/lib/auth/store";
import { usePermission } from "@/hooks/usePermission";
import { toast } from "@/lib/toast";
import {
  createAccessRole,
  createPolicy,
  deletePolicy,
  getPermissionCatalog,
  listPolicies,
  type AccessPolicyItem,
  type PermissionCatalogItem,
  updatePolicy,
} from "@/lib/access/api";
import {
  addUserRole,
  getAllRoles,
  getUserPermissions,
  getUserRoles,
  removeUserRole,
  type AccessUserRoleAssignment,
  type EffectivePermissionsResponse,
  type RoleItem,
} from "@/lib/users/api";
import { LockCard } from "./LockCard";
import { UserRolesSection } from "./UserRolesSection";
import { UserPermissionsSection } from "./UserPermissionsSection";

export function UserAccessTab({
  open,
  active,
  user,
  onRootDetected,
}: {
  open: boolean;
  active: boolean;
  user: UserListItem | null;
  onRootDetected?: (value: boolean) => void;
}) {
  const { check } = usePermission();
  const tenantId = useAuthStore((s) => s.tenantId);
  const viewerPermissions = useAuthStore((s) => s.permissions);
  const isRoot = viewerPermissions.includes("*");

  const [accessSearch, setAccessSearch] = useState("");
  const [targetPermissions, setTargetPermissions] = useState<EffectivePermissionsResponse | null>(null);
  const [targetPermissionsError, setTargetPermissionsError] = useState<string | null>(null);
  const [targetPermissionsLoading, setTargetPermissionsLoading] = useState(false);

  const [userRoles, setUserRoles] = useState<AccessUserRoleAssignment[] | null>(null);
  const [userRolesError, setUserRolesError] = useState<string | null>(null);
  const [userRolesLoading, setUserRolesLoading] = useState(false);

  const [rolesCatalog, setRolesCatalog] = useState<RoleItem[] | null>(null);
  const [rolesCatalogError, setRolesCatalogError] = useState<string | null>(null);

  const [permissionCatalog, setPermissionCatalog] = useState<PermissionCatalogItem[] | null>(null);
  const [permissionCatalogError, setPermissionCatalogError] = useState<string | null>(null);
  const [permissionCatalogLoading, setPermissionCatalogLoading] = useState(false);

  const [overridePolicies, setOverridePolicies] = useState<AccessPolicyItem[] | null>(null);
  const [overridePoliciesLoading, setOverridePoliciesLoading] = useState(false);
  const [overridePoliciesError, setOverridePoliciesError] = useState<string | null>(null);

  const accessAbortRef = useRef<AbortController | null>(null);

  const canViewAccess =
    isRoot || check("access.user_roles.read") || check("access.roles.read") || check("access.policies.read");
  const canManageRoles = isRoot || check("access.user_roles.manage");
  const canManagePolicies =
    isRoot || (check("access.policies.create") && check("access.policies.update") && check("access.policies.delete"));
  const canLoadPermissionCatalog = isRoot || check("access.roles.read") || check("access.permissions.read");

  const overrideRoleCode = useMemo(() => {
    if (!user) return "";
    const compact = user.userId.replace(/-/g, "");
    return `u_${compact}`;
  }, [user]);

  const effectivePermissionSet = useMemo(() => {
    const list = targetPermissions?.permissions ?? [];
    return new Set(list);
  }, [targetPermissions]);

  const isTargetRoot = useMemo(() => effectivePermissionSet.has("*"), [effectivePermissionSet]);

  useEffect(() => {
    onRootDetected?.(isTargetRoot);
  }, [isTargetRoot, onRootDetected]);

  const policyByPermissionId = useMemo(() => {
    const map = new Map<string, AccessPolicyItem>();
    for (const p of overridePolicies ?? []) map.set(p.permissionId, p);
    return map;
  }, [overridePolicies]);

  const filteredPermissionCatalog = useMemo(() => {
    const items = permissionCatalog ?? [];

    // Deduplicate
    const uniqueItems = Array.from(new Map(items.map(p => [p.id, p])).values());

    const q = accessSearch.trim().toLowerCase();
    if (!q) return uniqueItems;
    return uniqueItems.filter((p) => {
      const hay = [p.id, p.title, p.resource, p.action].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [permissionCatalog, accessSearch]);

  async function loadUserPermissions(signal?: AbortSignal) {
    if (!user) return;
    setTargetPermissionsLoading(true);
    setTargetPermissionsError(null);
    try {
      const res = await getUserPermissions(user.userId, tenantId, signal);
      setTargetPermissions(res);
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setTargetPermissions(null);
      setTargetPermissionsError(e instanceof Error ? e.message : "Не удалось загрузить права пользователя");
    } finally {
      setTargetPermissionsLoading(false);
    }
  }

  async function loadUserRoles(signal?: AbortSignal) {
    if (!user) return;
    setUserRolesLoading(true);
    setUserRolesError(null);
    try {
      const res = await getUserRoles(user.userId, signal);
      setUserRoles(res);
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setUserRoles(null);
      setUserRolesError(e instanceof Error ? e.message : "Не удалось загрузить роли пользователя");
    } finally {
      setUserRolesLoading(false);
    }
  }

  async function loadRolesCatalog(signal?: AbortSignal) {
    setRolesCatalogError(null);
    try {
      const res = await getAllRoles(signal);
      setRolesCatalog(res);
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setRolesCatalog([]);
      setRolesCatalogError("Не удалось загрузить роли (возможно, нет прав).");
    }
  }

  async function loadPermissionCatalog(signal?: AbortSignal) {
    if (!canLoadPermissionCatalog) return;
    setPermissionCatalogLoading(true);
    setPermissionCatalogError(null);
    try {
      const res = await getPermissionCatalog({ includeDeprecated: true, signal });
      setPermissionCatalog(res);
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setPermissionCatalog(null);
      setPermissionCatalogError(e instanceof Error ? e.message : "Не удалось загрузить каталог прав");
    } finally {
      setPermissionCatalogLoading(false);
    }
  }

  async function loadOverridePolicies(signal?: AbortSignal) {
    if (!overrideRoleCode) return;
    if (!(isRoot || check("access.policies.read"))) return;

    setOverridePoliciesLoading(true);
    setOverridePoliciesError(null);
    try {
      const res = await listPolicies({ roleCode: overrideRoleCode, tenantId, signal });
      setOverridePolicies(res);
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setOverridePolicies(null);
      setOverridePoliciesError(e instanceof Error ? e.message : "Не удалось загрузить политики пользователя");
    } finally {
      setOverridePoliciesLoading(false);
    }
  }

  async function reloadAccess() {
    if (!user) return;
    accessAbortRef.current?.abort();
    const controller = new AbortController();
    accessAbortRef.current = controller;

    await Promise.all([
      loadUserPermissions(controller.signal),
      loadUserRoles(controller.signal),
      loadRolesCatalog(controller.signal),
      loadPermissionCatalog(controller.signal),
      loadOverridePolicies(controller.signal),
    ]);
  }

  useEffect(() => {
    if (!open || !user) return;
    if (!active) return;
    if (!canViewAccess) return;
    void reloadAccess();
    return () => accessAbortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, user?.userId, tenantId, canViewAccess, canLoadPermissionCatalog]);

  const [roleToAdd, setRoleToAdd] = useState<string[]>([]);

  async function ensureOverrideRole() {
    if (!user) return;
    if (!overrideRoleCode) return;

    try {
      await createAccessRole(overrideRoleCode, `User Override: ${user.userId.slice(0, 8)}`);
    } catch {
      // ignore (role may already exist)
    }

    const assigned = (userRoles ?? []).some((r) => r.roleCode === overrideRoleCode);
    if (!assigned) {
      await addUserRole(user.userId, overrideRoleCode, { tenantId });
    }
  }

  async function handleAddRole() {
    if (!user) return;
    const code = roleToAdd[0];
    if (!code) return;
    if (!canManageRoles) return;

    try {
      await addUserRole(user.userId, code, { tenantId });
      toast.success("Роль назначена");
      setRoleToAdd([]);
      await loadUserRoles();
      await loadUserPermissions();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Не удалось назначить роль");
    }
  }

  async function handleRemoveRole(roleCode: string, opts?: { tenantId?: string; nodeId?: string }) {
    if (!user) return;
    if (!canManageRoles) return;
    try {
      await removeUserRole(user.userId, roleCode, opts);
      toast.success("Роль удалена");
      await loadUserRoles();
      await loadUserPermissions();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Не удалось удалить роль");
    }
  }

  async function setPermissionOverride(permissionId: string, desired: boolean) {
    if (!user) return;
    if (!canManagePolicies) return;
    if (!permissionId) return;

    try {
      await ensureOverrideRole();

      const existing = policyByPermissionId.get(permissionId);
      const effect: "ALLOW" | "DENY" = desired ? "ALLOW" : "DENY";
      const priority = 0; // High priority for manual overrides

      if (!existing) {
        await createPolicy({ roleCode: overrideRoleCode, permissionId, effect, priority, tenantId });
      } else if (existing.effect !== effect || existing.priority !== priority) {
        await updatePolicy(existing.id, { effect, priority });
      }

      toast.success(desired ? "Право включено" : "Право выключено");

      await Promise.all([loadOverridePolicies(), loadUserPermissions()]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Не удалось обновить право");
    }
  }

  async function clearPermissionOverride(permissionId: string) {
    if (!canManagePolicies) return;
    const existing = policyByPermissionId.get(permissionId);
    if (!existing) return;
    try {
      await deletePolicy(existing.id);
      toast.success("Переопределение удалено");
      await Promise.all([loadOverridePolicies(), loadUserPermissions()]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Не удалось удалить переопределение");
    }
  }

  if (!user) return null;

  if (!canViewAccess) {
    return (
      <LockCard>
        Нужны права <code className="text-foreground/80">access.user_roles.read</code>,{" "}
        <code className="text-foreground/80">access.roles.read</code> или{" "}
        <code className="text-foreground/80">access.policies.read</code> (или ROOT{" "}
        <code className="text-foreground/80">*</code>).
      </LockCard>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      <UserRolesSection
        userRoles={userRoles}
        userRolesLoading={userRolesLoading}
        userRolesError={userRolesError}
        rolesCatalog={rolesCatalog}
        rolesCatalogError={rolesCatalogError}
        canManageRoles={canManageRoles}
        overrideRoleCode={overrideRoleCode}
        roleToAdd={roleToAdd}
        setRoleToAdd={setRoleToAdd}
        onAddRole={handleAddRole}
        onRemoveRole={handleRemoveRole}
        onReload={reloadAccess}
      />

      <UserPermissionsSection
        permissionCatalog={permissionCatalog}
        permissionCatalogError={permissionCatalogError}
        permissionCatalogLoading={permissionCatalogLoading}
        filteredPermissionCatalog={filteredPermissionCatalog}
        accessSearch={accessSearch}
        setAccessSearch={setAccessSearch}
        isTargetRoot={isTargetRoot}
        effectivePermissionSet={effectivePermissionSet}
        policyByPermissionId={policyByPermissionId}
        canManagePolicies={canManagePolicies}
        onClearOverride={clearPermissionOverride}
        onSetOverride={setPermissionOverride}
        onReload={loadPermissionCatalog}
      />
    </div>
  );
}
