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

    return (
        <div className="rounded-[20px] border border-border/50 bg-surface shadow-sm overflow-hidden min-h-[240px] flex flex-col">
            <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between bg-card/5">
                <div>
                    <div className="text-[14px] font-semibold text-foreground">Назначенные роли</div>
                    <p className="text-[12px] text-foreground/50 mt-0.5">
                        Управление системными и функциональными ролями пользователя.
                    </p>
                </div>
                <Button view="flat" size="m" onClick={onReload} className="rounded-[10px]">
                    Обновить
                </Button>
            </div>

            <div className="p-5 flex-1">
                {userRolesError && (
                    <div className="mb-4 p-3 rounded-[12px] bg-destructive/10 border border-destructive/20 text-[12px] text-destructive flex items-center gap-2">
                        <span className="font-bold">Ошибка:</span> {userRolesError}
                    </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                    {userRolesLoading && (
                        <div className="w-full flex justify-center py-4">
                            <div className="animate-pulse text-[13px] text-foreground/40 font-medium">Загрузка ролей...</div>
                        </div>
                    )}

                    {!userRolesLoading && filteredRoles.length > 0 ? (
                        filteredRoles.map((r) => (
                            <div
                                key={`${r.tenantId}:${r.nodeId}:${r.roleCode}`}
                                className="group inline-flex items-center gap-2 rounded-[10px] border border-border/60 bg-background pl-3 pr-2 py-1.5 transition-all hover:border-border-hover hover:bg-muted/30 shadow-sm"
                            >
                                <div className="flex flex-col">
                                    <span className="text-[13px] font-bold text-foreground leading-none">{r.roleName || r.roleCode}</span>
                                    {r.roleName && <span className="text-[10px] text-foreground/40 font-mono mt-0.5">{r.roleCode}</span>}
                                </div>

                                {canManageRoles && (
                                    <button
                                        type="button"
                                        className="ml-1 p-1 rounded-md text-foreground/30 hover:text-destructive hover:bg-destructive/10 transition-colors"
                                        onClick={() => onRemoveRole(r.roleCode, { tenantId: r.tenantId, nodeId: r.nodeId })}
                                        aria-label="Удалить роль"
                                    >
                                        <Icon data={Xmark} size={14} />
                                    </button>
                                )}
                            </div>
                        ))
                    ) : (
                        !userRolesLoading && (
                            <div className="w-full py-6 flex flex-col items-center justify-center border-2 border-dashed border-border/40 rounded-[16px]">
                                <div className="text-[13px] text-foreground/30 font-medium italic">Роли не назначены</div>
                            </div>
                        )
                    )}
                </div>
            </div>

            <div className="p-5 bg-card/5 border-t border-border/40">
                <div className="flex flex-col sm:flex-row items-end gap-3">
                    <div className="flex-1 w-full space-y-1.5">
                        <label className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold ml-1">Выбрать новую роль</label>
                        <Select
                            disabled={!canManageRoles}
                            size="l"
                            value={roleToAdd}
                            onUpdate={setRoleToAdd}
                            options={roleOptions}
                            placeholder="Выберите из каталога..."
                            className="w-full rounded-[12px]"
                        />
                    </div>
                    <Button
                        view="action"
                        size="l"
                        disabled={!canManageRoles || roleToAdd.length === 0}
                        onClick={onAddRole}
                        className="rounded-[12px] px-8 h-[44px]"
                    >
                        Назначить
                    </Button>
                </div>
                {rolesCatalogError && (
                    <div className="mt-2 text-[11px] text-destructive ml-1">{rolesCatalogError}</div>
                )}
            </div>
        </div>
    );
}
