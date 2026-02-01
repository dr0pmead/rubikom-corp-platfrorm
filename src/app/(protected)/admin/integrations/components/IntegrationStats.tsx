"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, Activity, ShieldCheck, Timer } from "lucide-react";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    AreaChart,
    Area,
} from "recharts";
import { getIntegrationStatsSummary, IntegrationStatsSummaryResponse } from "@/lib/integration/api";
import { cn } from "@/lib/utils";

interface IntegrationStatsProps {
    partnerId: string;
}

function StatCard({
    title,
    value,
    subValue,
    icon: IconComponent,
    tone = "default"
}: {
    title: string;
    value: string | number;
    subValue?: string;
    icon: any;
    tone?: "default" | "success" | "danger" | "warning" | "brand"
}) {
    const toneStyles = {
        default: "text-muted-foreground",
        success: "text-emerald-600 dark:text-emerald-500",
        danger: "text-red-600 dark:text-red-500",
        warning: "text-orange-600 dark:text-orange-500",
        brand: "text-brand-500",
    };

    return (
        <div className="p-4 rounded-[8px] bg-[var(--rplus-input-bg-base)] hover:bg-[var(--rplus-input-bg-hover)] transition-colors flex items-start justify-between group cursor-default">
            <div>
                <div className="text-[13px] font-medium text-muted-foreground mb-1">{title}</div>
                <div className="text-xl font-bold text-[var(--rplus-input-text)] tracking-tight">{value}</div>
                {subValue && <div className="text-[11px] text-muted-foreground mt-1 opacity-70">{subValue}</div>}
            </div>
            <div className={cn("p-1.5 rounded-md transition-colors bg-transparent", toneStyles[tone])}>
                <IconComponent size={18} className="opacity-70 group-hover:opacity-100 transition-opacity" />
            </div>
        </div>
    );
}

export function IntegrationStats({ partnerId }: IntegrationStatsProps) {
    const [stats, setStats] = useState<IntegrationStatsSummaryResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        setIsLoading(true);
        const now = new Date();
        const from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        getIntegrationStatsSummary({
            partnerId,
            from: from.toISOString(),
            to: now.toISOString(),
        })
            .then((data) => {
                if (mounted) {
                    setStats(data);
                    setIsLoading(false);
                }
            })
            .catch(() => {
                if (mounted) setIsLoading(false);
            });

        return () => { mounted = false; };
    }, [partnerId]);

    const derived = useMemo(() => {
        if (!stats?.items?.length) {
            return {
                totalRequests: 0,
                errorRate: 0,
                avgLatencyMs: 0,
                maxLatencyMs: 0,
                scopeCount: 0,
                endpoints: [] as {
                    endpoint: string;
                    count: number;
                    errorCount: number;
                    errorRate: number;
                    avgLatencyMs: number;
                    maxLatencyMs: number;
                }[],
            };
        }

        let totalRequests = 0;
        let totalErrors = 0;
        let weightedLatency = 0;
        let maxLatencyMs = 0;
        const scopes = new Set<string>();
        const byEndpoint = new Map<string, { count: number; errorCount: number; weightedLatency: number; maxLatencyMs: number }>();

        for (const row of stats.items) {
            totalRequests += row.count;
            totalErrors += row.errorCount;
            weightedLatency += row.avgLatencyMs * row.count;
            if (row.maxLatencyMs > maxLatencyMs) maxLatencyMs = row.maxLatencyMs;
            if (row.scope) scopes.add(row.scope);

            const endpoint = row.endpoint || "unknown";
            const current = byEndpoint.get(endpoint) ?? { count: 0, errorCount: 0, weightedLatency: 0, maxLatencyMs: 0 };
            current.count += row.count;
            current.errorCount += row.errorCount;
            current.weightedLatency += row.avgLatencyMs * row.count;
            if (row.maxLatencyMs > current.maxLatencyMs) current.maxLatencyMs = row.maxLatencyMs;
            byEndpoint.set(endpoint, current);
        }

        const avgLatencyMs = totalRequests > 0 ? Math.round(weightedLatency / totalRequests) : 0;
        const errorRate = totalRequests > 0 ? totalErrors / totalRequests : 0;

        const endpoints = Array.from(byEndpoint.entries())
            .map(([endpoint, value]) => {
                const avg = value.count > 0 ? Math.round(value.weightedLatency / value.count) : 0;
                return {
                    endpoint,
                    count: value.count,
                    errorCount: value.errorCount,
                    errorRate: value.count > 0 ? value.errorCount / value.count : 0,
                    avgLatencyMs: avg,
                    maxLatencyMs: value.maxLatencyMs,
                };
            })
            .sort((a, b) => b.count - a.count);

        return {
            totalRequests,
            errorRate,
            avgLatencyMs,
            maxLatencyMs,
            scopeCount: scopes.size,
            endpoints,
        };
    }, [stats]);

    if (isLoading) {
        return <div className="p-12 text-center text-muted-foreground">Загрузка статистики...</div>;
    }

    if (!stats) return null;

    const chartData = derived.endpoints.map((row) => ({
        endpoint: row.endpoint.length > 18 ? `${row.endpoint.slice(0, 18)}…` : row.endpoint,
        fullEndpoint: row.endpoint,
        requests: row.count,
        errors: row.errorCount,
        errorRate: Math.round(row.errorRate * 10000) / 100,
        avgLatency: row.avgLatencyMs,
        maxLatency: row.maxLatencyMs,
    }));

    return (
        <div className="p-8 h-full overflow-y-auto">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <BarChart3 className="text-foreground" size={20} />
                <span>Обзор активности</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                    title="Всего запросов"
                    value={derived.totalRequests.toLocaleString()}
                    subValue="За последние 30 дней"
                    icon={Activity}
                    tone="brand"
                />
                <StatCard
                    title="Средняя задержка"
                    value={`${derived.avgLatencyMs} ms`}
                    subValue={`Max: ${derived.maxLatencyMs} ms`}
                    icon={Timer}
                    tone={derived.avgLatencyMs > 200 ? "warning" : "success"}
                />
                <StatCard
                    title="Уровень ошибок"
                    value={`${(derived.errorRate * 100).toFixed(2)}%`}
                    subValue="В пределах нормы"
                    icon={ShieldCheck}
                    tone={derived.errorRate > 0.05 ? "danger" : "default"}
                />
                <StatCard
                    title="Скопы"
                    value={derived.scopeCount}
                    subValue={stats.to ? `До: ${new Date(stats.to).toLocaleDateString()}` : "Нет активности"}
                    icon={ShieldCheck}
                    tone="default"
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="rounded-xl border border-border/40 bg-surface/30 p-5">
                    <div className="text-sm font-semibold mb-4">Запросы / Ошибки</div>
                    <div className="h-[260px]">
                        {chartData.length === 0 ? (
                            <div className="text-sm text-muted-foreground">Нет данных</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} barGap={4}>
                                    <CartesianGrid stroke="rgba(148,163,184,0.15)" vertical={false} />
                                    <XAxis
                                        dataKey="endpoint"
                                        tick={{ fill: "var(--foreground)", fontSize: 11 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip
                                        cursor={{ fill: "rgba(148,163,184,0.08)" }}
                                        contentStyle={{
                                            background: "var(--rplus-input-bg-base)",
                                            border: "1px solid rgba(148,163,184,0.2)",
                                            borderRadius: 8,
                                            color: "var(--rplus-input-text)",
                                        }}
                                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullEndpoint ?? ""}
                                    />
                                    <Bar dataKey="requests" fill="rgba(59,130,246,0.8)" radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="errors" fill="rgba(239,68,68,0.7)" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-border/40 bg-surface/30 p-5">
                    <div className="text-sm font-semibold mb-4">Задержка (avg / max)</div>
                    <div className="h-[260px]">
                        {chartData.length === 0 ? (
                            <div className="text-sm text-muted-foreground">Нет данных</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chartData}>
                                    <CartesianGrid stroke="rgba(148,163,184,0.15)" vertical={false} />
                                    <XAxis
                                        dataKey="endpoint"
                                        tick={{ fill: "var(--foreground)", fontSize: 11 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip
                                        cursor={{ fill: "rgba(148,163,184,0.08)" }}
                                        contentStyle={{
                                            background: "var(--rplus-input-bg-base)",
                                            border: "1px solid rgba(148,163,184,0.2)",
                                            borderRadius: 8,
                                            color: "var(--rplus-input-text)",
                                        }}
                                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullEndpoint ?? ""}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="avgLatency"
                                        stroke="rgba(16,185,129,0.9)"
                                        fill="rgba(16,185,129,0.25)"
                                        strokeWidth={2}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="maxLatency"
                                        stroke="rgba(251,146,60,0.9)"
                                        fill="rgba(251,146,60,0.15)"
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-6 rounded-xl border border-border/40 bg-surface/30 p-5">
                <div className="text-sm font-semibold mb-4">Уровень ошибок (%)</div>
                <div className="h-[220px]">
                    {chartData.length === 0 ? (
                        <div className="text-sm text-muted-foreground">Нет данных</div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} barGap={4}>
                                <CartesianGrid stroke="rgba(148,163,184,0.15)" vertical={false} />
                                <XAxis
                                    dataKey="endpoint"
                                    tick={{ fill: "var(--foreground)", fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                    unit="%"
                                />
                                <Tooltip
                                    cursor={{ fill: "rgba(148,163,184,0.08)" }}
                                    contentStyle={{
                                        background: "var(--rplus-input-bg-base)",
                                        border: "1px solid rgba(148,163,184,0.2)",
                                        borderRadius: 8,
                                        color: "var(--rplus-input-text)",
                                    }}
                                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullEndpoint ?? ""}
                                />
                                <Bar dataKey="errorRate" fill="rgba(239,68,68,0.8)" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>
        </div>
    );
}
