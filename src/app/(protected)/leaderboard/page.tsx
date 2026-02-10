"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Gear, ArrowsRotateRight, Camera, Flask } from "@gravity-ui/icons";
import { Icon, Avatar } from "@gravity-ui/uikit";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { Button } from "@/components/rplus-ui/Button";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { PeriodSelect } from "@/components/rplus-ui/DateSelect";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { toast } from "@/lib/toast";
import {
    getLeaderboard,
    triggerSnapshot,
    triggerRecalculation,
    testActivity,
    type LeaderboardEntry,
} from "@/lib/loyalty/api";
import { getHrProfile } from "@/lib/hr/api/profile";
import { getHrFileUrl } from "@/lib/hr/api/files";
import type { HrProfileResponse } from "@/lib/hr/api/types";
import type { RegistryColumn, RegistryRowModel, RegistryCell } from "@/components/rplus-ui/registry/types";

const MONTH_NAMES = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
];

interface EnrichedEntry extends LeaderboardEntry {
    hrProfile?: HrProfileResponse | null;
}

// Normalize GUID format (add dashes if missing)
const normalizeGuid = (id: string): string => {
    if (id.includes("-")) return id;
    if (id.length === 32) {
        return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
    }
    return id;
};

export default function LeaderboardPage() {
    const router = useRouter();

    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState<number | null>(null);
    const [entries, setEntries] = useState<EnrichedEntry[]>([]);
    const [totalParticipants, setTotalParticipants] = useState(0);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const loadLeaderboard = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getLeaderboard({
                year,
                month: month ?? undefined,
                limit: 50,
            });

            // Enrich entries with HR profile data (FIO)
            const enriched: EnrichedEntry[] = await Promise.all(
                data.entries.map(async (entry) => {
                    try {
                        const normalizedId = normalizeGuid(entry.userId);
                        const result = await getHrProfile(normalizedId);
                        const hrProfile = result.status === "ok" ? result.profile : null;
                        return { ...entry, userId: normalizedId, hrProfile };
                    } catch {
                        return { ...entry, hrProfile: null };
                    }
                })
            );

            setEntries(enriched);
            setTotalParticipants(data.totalParticipants);
        } catch (err) {
            console.error("Failed to load leaderboard:", err);
            toast.error("Ошибка загрузки лидерборда");
        } finally {
            setLoading(false);
        }
    }, [year, month]);

    useEffect(() => {
        loadLeaderboard();
    }, [loadLeaderboard]);

    const handleSnapshot = async () => {
        setActionLoading("snapshot");
        try {
            const result = await triggerSnapshot({ year, month: month ?? undefined });
            if (result.success) {
                toast.success(`Снапшот создан: ${result.snapshotsCreated} снапшотов, ${result.rewardsPending} наград`);
                loadLeaderboard();
            } else {
                toast.error(result.error || "Ошибка снапшота");
            }
        } catch (err) {
            toast.error("Ошибка создания снапшота");
        } finally {
            setActionLoading(null);
        }
    };

    const handleRecalculation = async () => {
        setActionLoading("recalc");
        try {
            const result = await triggerRecalculation({ force: true, year, month: month ?? undefined });
            if (result.success) {
                toast.success(`Пересчёт выполнен: ${result.updatedUsers} пользователей обновлено`);
                loadLeaderboard();
            } else if (result.skipped) {
                toast.info("Пересчёт пропущен: нет изменений");
            } else {
                toast.error(result.error || "Ошибка пересчёта");
            }
        } catch (err) {
            toast.error("Ошибка пересчёта");
        } finally {
            setActionLoading(null);
        }
    };

    const handleTestData = async () => {
        setActionLoading("test");
        try {
            const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const randomUser = entries[0]?.userId || "test-user";
            const randomPoints = Math.floor(Math.random() * 500) + 100;

            const result = await testActivity({
                userId: randomUser,
                points: randomPoints,
                year: prevMonth.getFullYear(),
                month: prevMonth.getMonth() + 1,
            });

            if (result.success) {
                toast.success(`Тест: +${randomPoints} баллов для ${randomUser}`);
                loadLeaderboard();
            } else {
                toast.error("Ошибка тестовых данных");
            }
        } catch (err) {
            toast.error("Ошибка тестовых данных");
        } finally {
            setActionLoading(null);
        }
    };

    const formatFio = (profile?: HrProfileResponse | null): string => {
        if (!profile) return "—";
        const parts = [profile.lastName, profile.firstName, profile.middleName].filter(Boolean);
        return parts.length > 0 ? parts.join(" ") : "—";
    };

    const getAvatarUrl = (userId: string, profile?: HrProfileResponse | null): string | undefined => {
        if (!profile?.photoFileId) return undefined;
        return getHrFileUrl(userId, profile.photoFileId);
    };

    const columns: RegistryColumn[] = useMemo(() => [
        { id: "rank", label: "Ранг", width: "80px", align: "center" },
        { id: "user", label: "Пользователь", width: "1fr" },
        { id: "points", label: "Баллы", width: "120px", align: "right" },
    ], []);

    const rows: RegistryRowModel[] = useMemo(() => {
        return entries.map((entry) => ({
            id: entry.userId,
            onClick: () => router.push(`/users/${entry.userId}`),
            cells: [
                {
                    type: "text",
                    text: String(entry.rank),
                    align: "left",
                } as RegistryCell,
                {
                    type: "custom",
                    content: (
                        <div className="flex items-center gap-3">
                            <Avatar
                                size="s"
                                imgUrl={getAvatarUrl(entry.userId, entry.hrProfile)}
                                text={formatFio(entry.hrProfile).charAt(0)}
                            />
                            <span className="text-sm">{formatFio(entry.hrProfile)}</span>
                        </div>
                    ),
                } as RegistryCell,
                {
                    type: "text",
                    text: entry.points.toLocaleString(),
                    align: "right",
                } as RegistryCell,
            ],
        }));
    }, [entries, router]);

    const periodText = month ? MONTH_NAMES[month - 1] : "Год";

    return (
        <AccessGate capability={[Permissions.LOYALTY_GRAPH_RULES_READ]}>
            <PageShell
                title="Таблица лидеров"
                description={`${periodText} ${year} • ${totalParticipants} участников`}
                toolbar={
                    <PeriodSelect
                        year={year}
                        month={month}
                        onYearChange={setYear}
                        onMonthChange={setMonth}
                    />
                }
                actions={
                    <div className="flex items-center gap-2">
                        <ActionMenu
                            align="end"
                            side="bottom"
                            trigger={
                                <Button view="flat" size="l" className="h-[40px] w-[40px] p-0 flex items-center justify-center text-muted-foreground hover:text-foreground" title="Меню">
                                    <Icon data={Gear} size={18} />
                                </Button>
                            }
                            items={[
                                [
                                    {
                                        label: "Добавить тест данные",
                                        icon: Flask,
                                        onClick: handleTestData,
                                        disabled: actionLoading === "test",
                                    },
                                    {
                                        label: "Пересчитать скидки",
                                        icon: ArrowsRotateRight,
                                        onClick: handleRecalculation,
                                        disabled: actionLoading === "recalc",
                                    },
                                ]
                            ]}
                        />
                        <Button
                            size="l"
                            onClick={handleSnapshot}
                            disabled={actionLoading === "snapshot"}
                        >
                            <Icon data={Camera} className="mr-2" />
                            Сохранить снапшот
                        </Button>
                    </div>
                }
            >
                <RegistryTable
                    columns={columns}
                    rows={rows}
                    isLoading={loading}
                    emptyState={
                        <EmptyState
                            title="Нет данных"
                            description="За выбранный период нет записей в лидерборде"
                        />
                    }
                    className="flex-1"
                />
            </PageShell>
        </AccessGate>
    );
}
