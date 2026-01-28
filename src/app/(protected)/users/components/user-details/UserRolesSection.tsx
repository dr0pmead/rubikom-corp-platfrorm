"use client";

import React from "react";
import { Button, Icon, Select } from "@gravity-ui/uikit";
import { Xmark } from "@gravity-ui/icons";
import type { AccessUserRoleAssignment, RoleItem } from "@/lib/users/api";
import { cn } from "@/lib/utils";

interface UserRolesSectionProps {
    userRoles: AccessUserRoleAssignment[] | null;
    userRolesLoading: boolean;
    userRolesError: string | null;
    rolesCatalog: RoleItem[] | null;
    rolesCatalogError: string | null;
    canManageRoles: boolean;
    overrideRoleCode: string;
    roleToAdd: string[];
    setRoleToAdd: (role: string[]) => void;
    onAddRole: () => void;
    onRemoveRole: (roleCode: string, opts?: { tenantId?: string; nodeId?: string }) => void;
    onReload: () => void;
}

export function UserRolesSection({
    userRoles,
    userRolesLoading,
    userRolesError,
    rolesCatalog,
    rolesCatalogError,
    canManageRoles,
    overrideRoleCode,
    roleToAdd,
    setRoleToAdd,
    onAddRole,
    onRemoveRole,
    onReload,
}: UserRolesSectionProps) {
    const roleOptions = (rolesCatalog ?? []).map((r) => ({
        value: r.code,
        content: r.name ? `${r.name} (${r.code})` : r.code,
    }));

    const filteredRoles = (userRoles ?? []).filter((r) => r.roleCode !== overrideRoleCode);

    const labelClass = "text-[11px] font-semibold text-foreground/70 flex items-center mb-1.5";
    const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

    return (
        <div className="px-1 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-6 border-b border-border/40">
                <div>
                    <h3 className="text-lg font-bold tracking-tight text-foreground">Назначенные роли</h3>
                    <p className="text-[13px] text-muted-foreground mt-1">Системные и функциональные роли</p>
                </div>
                <Button view="flat" size="l" onClick={onReload} title="Обновить">
                    <Icon data={Xmark} className="rotate-45" size={18} />
                </Button>
            </div>

            <section>
                <div className={sectionTitleClass}>Активные роли</div>

                {userRolesError && (
                    <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-[12px] text-destructive flex items-center gap-2">
                        <span className="font-bold">Ошибка:</span> {userRolesError}
                    </div>
                )}

                <div className="flex flex-wrap gap-2 mb-8">
                    {userRolesLoading && (
                        <div className="py-2 text-[13px] text-muted-foreground animate-pulse">Загрузка...</div>
                    )}

                    {!userRolesLoading && filteredRoles.length > 0 ? (
                        filteredRoles.map((r) => (
                            <div
                                key={`${r.tenantId}:${r.nodeId}:${r.roleCode}`}
                                className="group inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 shadow-sm transition-all hover:border-foreground/20"
                            >
                                <div className="flex flex-col">
                                    <span className="text-[13px] font-medium text-foreground leading-none">{r.roleName || r.roleCode}</span>
                                    {r.roleName && <span className="text-[10px] text-muted-foreground font-mono mt-0.5">{r.roleCode}</span>}
                                </div>

                                {canManageRoles && (
                                    <button
                                        type="button"
                                        className="ml-1 p-0.5 rounded-md text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors"
                                        onClick={() => onRemoveRole(r.roleCode, { tenantId: r.tenantId, nodeId: r.nodeId })}
                                    >
                                        <Icon data={Xmark} size={14} />
                                    </button>
                                )}
                            </div>
                        ))
                    ) : (
                        !userRolesLoading && (
                            <div className="text-[13px] text-muted-foreground italic py-2">Роли не назначены</div>
                        )
                    )}
                </div>

                <div className="max-w-md space-y-2">
                    <label className={labelClass}>Назначить новую роль</label>
                    <div className="flex items-center gap-2">
                        <Select
                            disabled={!canManageRoles}
                            size="l"
                            value={roleToAdd}
                            onUpdate={setRoleToAdd}
                            options={roleOptions}
                            placeholder="Выберите из каталога..."
                            className="w-full"
                            view="normal"
                        />
                        <Button
                            view="action"
                            size="l"
                            disabled={!canManageRoles || roleToAdd.length === 0}
                            onClick={onAddRole}
                        >
                            Добавить
                        </Button>
                    </div>
                    {rolesCatalogError && (
                        <div className="text-[11px] text-destructive">{rolesCatalogError}</div>
                    )}
                </div>
            </section>
        </div>
    );
}
