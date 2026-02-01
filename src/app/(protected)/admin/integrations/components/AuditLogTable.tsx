"use client";

import { useEffect, useState } from "react";
import { Icon } from "@gravity-ui/uikit";
import { CircleInfo, TriangleExclamation, CircleCheck, Clock } from "@gravity-ui/icons";
import { getIntegrationLogs, IntegrationLogEntry } from "@/lib/integration/api";
import { cn } from "@/lib/utils";

interface AuditLogTableProps {
    partnerId: string;
}

export function AuditLogTable({ partnerId }: AuditLogTableProps) {
    const [logs, setLogs] = useState<IntegrationLogEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        setIsLoading(true);
        getIntegrationLogs({ partnerId, limit: 200 })
            .then((data) => {
                if (mounted) {
                    setLogs(data.items ?? []);
                    setIsLoading(false);
                }
            })
            .catch(() => {
                if (mounted) setIsLoading(false);
            });

        return () => { mounted = false; };
    }, [partnerId]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-12 text-muted-foreground">
                Загрузка логов...
            </div>
        );
    }

    if (logs.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-muted-foreground border border-dashed border-border/40 rounded-xl bg-secondary/10 m-8">
                <Icon data={CircleInfo} size={24} className="mb-2 opacity-50" />
                <span className="text-sm">Нет записей в журнале событий</span>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            {/* Toolbar (Filters placeholder) */}
            <div className="flex items-center justify-between px-8 py-4 border-b border-border/40 bg-surface/30">
                <div className="text-sm font-medium text-foreground">
                    Журнал событий ({logs.length})
                </div>
                <div className="flex gap-2">
                    {/* Future filters: Status, Type, User */}
                    <div className="text-xs text-muted-foreground">Последние 24 часа</div>
                </div>
            </div>

            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-8 py-3 bg-muted/20 border-b border-border/40 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                <div className="col-span-1">Статус</div>
                <div className="col-span-2">Время</div>
                <div className="col-span-2">Тип</div>
                <div className="col-span-1">Код</div>
                <div className="col-span-1 text-right">Длительность</div>
                <div className="col-span-2 text-right">IP Адрес</div>
                <div className="col-span-3 text-right">ID События</div>
            </div>

            {/* Table Body */}
            <div className="flex-1 overflow-y-auto px-8 py-2">
                {logs.map((log) => (
                    <div
                        key={log.id}
                        className="grid grid-cols-12 gap-4 py-3 border-b border-border/30 hover:bg-surface/50 items-center transition-colors text-[13px]"
                    >
                        {/* Status Icon */}
                        <div className="col-span-1 flex items-center">
                            {(log.statusCode ?? 0) >= 400 && <Icon data={TriangleExclamation} className="text-red-500" size={16} />}
                            {(log.statusCode ?? 0) >= 200 && (log.statusCode ?? 0) < 400 && (
                                <Icon data={CircleCheck} className="text-emerald-500" size={16} />
                            )}
                            {(log.statusCode ?? 0) === 0 && <Icon data={CircleInfo} className="text-orange-500" size={16} />}
                        </div>

                        {/* Time */}
                        <div className="col-span-2 font-mono text-muted-foreground text-[12px]">
                            {new Date(log.timestamp).toLocaleTimeString()}
                            <span className="opacity-50 ml-1.5 text-[10px]">{new Date(log.timestamp).toLocaleDateString()}</span>
                        </div>

                        {/* Type */}
                        <div className="col-span-2">
                            <span className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] uppercase font-bold border",
                                log.eventType === "auth" ? "bg-purple-500/10 text-purple-600 border-purple-500/20" :
                                    log.eventType === "proxy" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                                        "bg-secondary text-muted-foreground border-border"
                            )}>
                                {log.eventType}
                            </span>
                        </div>

                        {/* Status Code */}
                        <div className="col-span-1 font-mono">
                            <span className={cn(
                                (log.statusCode ?? 0) >= 400 ? "text-red-500 font-bold" : "text-emerald-600"
                            )}>
                                {log.statusCode ?? "-"}
                            </span>
                        </div>

                        {/* Duration */}
                        <div className="col-span-1 text-right font-mono text-xs text-muted-foreground">
                            {log.durationMs ?? 0}ms
                        </div>

                        {/* IP */}
                        <div className="col-span-2 text-right font-mono text-xs text-muted-foreground">
                            {log.clientIp || "—"}
                        </div>

                        {/* Event ID */}
                        <div className="col-span-3 text-right font-mono text-xs opacity-60 truncate" title={log.id}>
                            {log.id}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}





