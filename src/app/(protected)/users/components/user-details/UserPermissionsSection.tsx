"use client";

import React from "react";
import { Button, TextInput } from "@gravity-ui/uikit";
import { Checkbox } from "@/components/ui/checkbox";
import type { PermissionCatalogItem, AccessPolicyItem } from "@/lib/access/api";
import { cn } from "@/lib/utils";

interface UserPermissionsSectionProps {
    permissionCatalog: PermissionCatalogItem[] | null;
    permissionCatalogError: string | null;
    permissionCatalogLoading: boolean;
    filteredPermissionCatalog: PermissionCatalogItem[];
    accessSearch: string;
    setAccessSearch: (q: string) => void;
    isTargetRoot: boolean;
    effectivePermissionSet: Set<string>;
    policyByPermissionId: Map<string, AccessPolicyItem>;
    canManagePolicies: boolean;
    onClearOverride: (permissionId: string) => Promise<void>;
    onSetOverride: (permissionId: string, desired: boolean) => Promise<void>;
    onReload: () => void;
}

export function UserPermissionsSection({
    permissionCatalog,
    permissionCatalogError,
    permissionCatalogLoading,
    filteredPermissionCatalog,
    accessSearch,
    setAccessSearch,
    isTargetRoot,
    effectivePermissionSet,
    policyByPermissionId,
    canManagePolicies,
    onClearOverride,
    onSetOverride,
    onReload,
}: UserPermissionsSectionProps) {
    return (
        <div className="rounded-[20px] border border-border/50 bg-surface shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between bg-card/5">
                <div>
                    <div className="text-[14px] font-semibold text-foreground">Права доступа</div>
                    <p className="text-[12px] text-foreground/50 mt-0.5">
                        Детализация прав и точечные переопределения (Allow/Deny).
                    </p>
                </div>
                <Button view="flat" size="m" onClick={onReload} className="rounded-[10px]">
                    Синхронизировать
                </Button>
            </div>

            <div className="p-4 bg-muted/10 border-b border-border/30 flex flex-wrap items-center justify-between gap-4">
                <TextInput
                    size="l"
                    placeholder="Поиск по названию или ID права..."
                    value={accessSearch}
                    onUpdate={setAccessSearch}
                    className="w-full sm:max-w-[360px] rounded-[12px]"
                    hasClear
                />
                <div className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest bg-muted/40 px-3 py-1.5 rounded-full">
                    {permissionCatalogLoading ? "Обновление..." : `Всего: ${filteredPermissionCatalog.length}`}
                </div>
            </div>

            <div className="flex-1 max-h-[600px] overflow-y-auto p-5 space-y-3 custom-scrollbar">
                {permissionCatalogError && (
                    <div className="p-3 rounded-[12px] bg-destructive/10 border border-destructive/20 text-[12px] text-destructive">
                        {permissionCatalogError}
                    </div>
                )}

                {filteredPermissionCatalog.map((p) => {
                    const isAllowed = isTargetRoot || effectivePermissionSet.has(p.id);
                    const overrideValue = policyByPermissionId.get(p.id);
                    const isDisabled = isTargetRoot || !canManagePolicies;

                    return (
                        <div
                            key={p.id}
                            className={cn(
                                "flex items-center justify-between gap-4 rounded-[16px] border border-border/50 bg-card/20 px-4 py-3.5 transition-all hover:bg-card/40",
                                overrideValue && "border-primary/30 bg-primary/5 shadow-[0_0_10px_rgba(230,85,90,0.05)]",
                                p.deprecated && "opacity-60 saturate-50"
                            )}
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <div className="text-[13px] font-bold text-foreground truncate">{p.title || p.id}</div>
                                    {p.deprecated && (
                                        <span className="text-[9px] font-bold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded uppercase">Deprecated</span>
                                    )}
                                    {overrideValue && (
                                        <span className="text-[9px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded uppercase">Override</span>
                                    )}
                                </div>
                                <div className="text-[11px] font-mono text-foreground/40 truncate mt-0.5">{p.id}</div>
                            </div>

                            <div className="flex items-center gap-4">
                                {overrideValue && (
                                    <button
                                        type="button"
                                        className="text-[11px] font-bold text-primary hover:underline"
                                        disabled={!canManagePolicies || isTargetRoot}
                                        onClick={() => onClearOverride(p.id)}
                                    >
                                        Сбросить
                                    </button>
                                )}

                                <div className="flex items-center justify-center p-1 rounded-md transition-transform active:scale-90">
                                    <Checkbox
                                        checked={isAllowed}
                                        disabled={isDisabled}
                                        onCheckedChange={(v) => onSetOverride(p.id, Boolean(v))}
                                        className="h-5 w-5 rounded-[6px]"
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}

                {!permissionCatalogLoading && filteredPermissionCatalog.length === 0 && (
                    <div className="py-12 flex flex-col items-center justify-center text-center opacity-40">
                        <div className="text-[14px] font-medium italic">Ничего не найдено</div>
                        <p className="text-[12px] mt-1">Попробуйте изменить параметры поиска</p>
                    </div>
                )}
            </div>

            {isTargetRoot && (
                <div className="p-4 bg-primary/5 border-t border-primary/10">
                    <p className="text-[12px] text-primary font-medium text-center italic">
                        * Пользователь имеет статус ROOT. Все права разблокированы и не могут быть переопределены точечно.
                    </p>
                </div>
            )}
        </div>
    );
}
