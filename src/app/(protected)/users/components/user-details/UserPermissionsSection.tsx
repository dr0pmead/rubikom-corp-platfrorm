"use client";

import React from "react";
import { Button, TextInput, Icon } from "@gravity-ui/uikit";
import { Xmark } from "@gravity-ui/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import type { PermissionCatalogItem, AccessPolicyItem } from "@/lib/access/api";
import { cn } from "@/lib/utils";
import { getPermissionText, getDomainText } from "@/lib/access/permissions-locale";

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
    const labelClass = "text-[11px] font-semibold text-foreground/70 flex items-center mb-1.5";
    const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

    // Grouping logic
    const groups = React.useMemo(() => {
        const g: Record<string, typeof filteredPermissionCatalog> = {};
        for (const p of filteredPermissionCatalog) {
            const domain = p.id.split('.')[0] || "other";
            if (!g[domain]) g[domain] = [];
            g[domain].push(p);
        }
        return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0])); // Sort by key or label? Key is safer for stability.
    }, [filteredPermissionCatalog]);

    return (
        <div className="px-1 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-6 border-b border-border/40">
                <div>
                    <h3 className="text-lg font-bold tracking-tight text-foreground">Права доступа</h3>
                    <p className="text-[13px] text-muted-foreground mt-1">Детализация прав и точечные переопределения</p>
                </div>
                <Button view="flat" size="l" onClick={onReload} title="Синхронизировать">
                    <Icon data={Xmark} className="rotate-45" size={18} />
                </Button>
            </div>

            <section>
                <div className="flex items-center gap-4 mb-6">
                    <div className="flex-1 max-w-[400px]">
                        <TextInput
                            size="l"
                            view="normal"
                            placeholder="Поиск права..."
                            value={accessSearch}
                            onUpdate={setAccessSearch}
                            className="w-full"
                            hasClear
                        />
                    </div>
                    <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        {permissionCatalogLoading ? "ЗАГРУЗКА..." : `${filteredPermissionCatalog.length} В КАТАЛОГЕ`}
                    </div>
                </div>

                <div className="space-y-8">
                    {permissionCatalogError && (
                        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-[12px] text-destructive">
                            {permissionCatalogError}
                        </div>
                    )}

                    {!permissionCatalogLoading && filteredPermissionCatalog.length === 0 && (
                        <div className="text-center py-12 text-muted-foreground">Права не найдены</div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        {groups.map(([domain, items]) => (
                            <div key={domain} className="rounded-xl border border-border/60 bg-card/50 overflow-hidden flex flex-col h-full">
                                <div className="px-5 py-3 border-b border-border/40 bg-muted/20 flex items-center justify-between">
                                    <div className="font-bold text-sm tracking-tight text-foreground flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-primary/40"></span>
                                        {getDomainText(domain)}
                                    </div>
                                    <div className="text-[10px] font-mono text-muted-foreground bg-background/50 px-2 py-0.5 rounded border border-border/50">
                                        {domain}
                                    </div>
                                </div>
                                <div className="p-2 space-y-1">
                                    {items.map((p) => {
                                        const isAllowed = isTargetRoot || effectivePermissionSet.has(p.id);
                                        const overrideValue = policyByPermissionId.get(p.id);
                                        const isDisabled = isTargetRoot || !canManagePolicies;

                                        // Try to Russify title if possible, or use existing title
                                        // Since we don't have individual translations map in code, use p.title (which might be English).
                                        // User asked to Russify. I can try to clean up p.title or just use it.
                                        // Assuming p.title comes from backend.

                                        return (
                                            <div
                                                key={p.id}
                                                className={cn(
                                                    "group flex items-center justify-between gap-3 rounded-md px-3 py-2 transition-all hover:bg-muted/50",
                                                    overrideValue ? "bg-primary/5" : "bg-transparent"
                                                )}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <div className={cn("text-[13px] font-medium leading-tight", isAllowed ? "text-foreground" : "text-muted-foreground/80")}>
                                                            {getPermissionText(p.id, p.title ?? undefined)}
                                                        </div>
                                                        {overrideValue && (
                                                            <div className={cn(
                                                                "h-1.5 w-1.5 rounded-full shrink-0",
                                                                overrideValue.effect === "ALLOW" ? "bg-green-500 shadow-[0_0_4px_rgba(34,197,94,0.6)]" : "bg-destructive shadow-[0_0_4px_rgba(239,68,68,0.6)]"
                                                            )} />
                                                        )}
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground/60 font-mono mt-0.5 truncate group-hover:text-muted-foreground transition-colors">
                                                        {p.id}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    {/* Override Controls */}
                                                    {!isDisabled && (
                                                        <div className="flex items-center gap-3">
                                                            <Switch
                                                                checked={isAllowed}
                                                                onCheckedChange={(v) => onSetOverride(p.id, v)}
                                                                className={cn(
                                                                    "scale-75 data-[state=checked]:bg-primary",
                                                                    overrideValue?.effect === "DENY" && "data-[state=unchecked]:bg-destructive",
                                                                    overrideValue?.effect === "ALLOW" && "data-[state=checked]:bg-green-500"
                                                                )}
                                                            />
                                                            {overrideValue && (
                                                                <Button
                                                                    view="flat"
                                                                    size="s"
                                                                    onClick={() => onClearOverride(p.id)}
                                                                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive transition-colors"
                                                                    title="Сбросить переопределение"
                                                                >
                                                                    <Icon data={Xmark} size={14} />
                                                                </Button>
                                                            )}
                                                        </div>
                                                    )}
                                                    {/* Status Indicator for locked/root */}
                                                    {isDisabled && (
                                                        <div className={cn("text-[10px] uppercase font-bold px-1.5 py-0.5 rounded", isAllowed ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground")}>
                                                            {isAllowed ? "EST" : "НЕТ"}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {isTargetRoot && (
                    <div className="mt-4 p-3 bg-muted/30 rounded-lg text-center">
                        <p className="text-[11px] text-foreground/50 italic">
                            * Пользователь ROOT (супер-админ).
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}
