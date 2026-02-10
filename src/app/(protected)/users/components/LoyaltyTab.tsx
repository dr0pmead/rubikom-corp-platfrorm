"use client";

import { useCallback, useEffect, useState } from "react";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions, type Permission } from "@/lib/access/permissions";
import { TabContent } from "@/components/rplus-ui/TabContent";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { FieldRow } from "@/components/rplus-ui/FieldRow";
import { Input } from "@/components/rplus-ui/Input";
import { Button } from "@/components/rplus-ui/Button";
import { Select } from "@/components/rplus-ui/Select";
import { toast } from "@/lib/toast";
import {
    getLoyaltyProfile,
    getLoyaltyTransactions,
    getMonthlyPoints,
    accruePoints,
    type LoyaltyProfileResponse,
    type LoyaltyTransaction,
    type MonthlyPointsResponse,
} from "@/lib/loyalty/api";
import { useAuthStore } from "@/lib/auth/store";
import { cn } from "@/lib/utils";

// Source types that affect leaderboard categorization
const SOURCE_TYPE_OPTIONS = [
    { value: "activity", label: "Активность (лидерборд)" },
    { value: "manual", label: "Ручное начисление" },
    { value: "bonus", label: "Бонус" },
    { value: "reward", label: "Награда" },
    { value: "adjustment", label: "Корректировка" },
];

interface LoyaltyTabProps {
    userId: string;
}

export function LoyaltyTab({ userId }: LoyaltyTabProps) {
    const [profile, setProfile] = useState<LoyaltyProfileResponse | null>(null);
    const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
    const [monthlyPoints, setMonthlyPoints] = useState<MonthlyPointsResponse | null>(null);
    const [prevMonthPoints, setPrevMonthPoints] = useState<MonthlyPointsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [transactionsLoading, setTransactionsLoading] = useState(false);

    // Accrual modal state
    const [showAccrueModal, setShowAccrueModal] = useState(false);
    const [accrueAmount, setAccrueAmount] = useState("");
    const [accrueDesc, setAccrueDesc] = useState("");
    const [accrueSourceType, setAccrueSourceType] = useState("activity"); // Default to activity for leaderboard
    const [accruing, setAccruing] = useState(false);
    const [accrueBackdated, setAccrueBackdated] = useState(false);

    const permissions = useAuthStore((s) => s.permissions);
    const isRoot = permissions.includes("*") || permissions.includes("system:root");

    const loadProfile = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getLoyaltyProfile(userId);
            setProfile(data);
        } catch (e) {
            console.error("Failed to load loyalty profile", e);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    const loadTransactions = useCallback(async () => {
        if (!isRoot) return;
        setTransactionsLoading(true);
        try {
            const now = new Date();
            const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

            const [txData, mpData, prevMpData] = await Promise.all([
                getLoyaltyTransactions(userId, { pageSize: 20 }),
                getMonthlyPoints(userId, now.getFullYear(), now.getMonth() + 1),
                getMonthlyPoints(userId, prevMonth.getFullYear(), prevMonth.getMonth() + 1),
            ]);
            setTransactions(txData.transactions);
            setMonthlyPoints(mpData);
            setPrevMonthPoints(prevMpData);
        } catch (e) {
            console.error("Failed to load transactions", e);
        } finally {
            setTransactionsLoading(false);
        }
    }, [userId, isRoot]);

    useEffect(() => {
        void loadProfile();
        void loadTransactions();
    }, [loadProfile, loadTransactions]);

    const handleAccrue = async () => {
        if (accruing) return;
        const amount = parseInt(accrueAmount, 10);
        if (!amount || amount <= 0) {
            toast.error("Введите корректную сумму баллов");
            return;
        }

        setAccruing(true);
        try {
            // Calculate previous month if backdating
            const now = new Date();
            const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

            const result = await accruePoints({
                userId,
                amount,
                description: accrueDesc || (accrueBackdated ? "Тестовое начисление (прошлый месяц)" : undefined),
                source: accrueBackdated ? "admin_backdate" : "admin_manual",
                sourceType: accrueSourceType,
                sourceCategory: "admin",
                ...(accrueBackdated ? {
                    backdateYear: prevMonth.getFullYear(),
                    backdateMonth: prevMonth.getMonth() + 1,
                } : {}),
            });

            if (result.success) {
                const monthLabel = accrueBackdated ? ` за ${prevMonth.getMonth() + 1}/${prevMonth.getFullYear()}` : "";
                toast.success(`Начислено ${amount} баллов${monthLabel}`);
                setShowAccrueModal(false);
                setAccrueAmount("");
                setAccrueDesc("");
                setAccrueSourceType("activity");
                setAccrueBackdated(false);
                // Reload data
                void loadProfile();
                void loadTransactions();
            } else {
                toast.error(result.error || "Не удалось начислить баллы");
            }
        } catch (e: any) {
            toast.error(e?.message || "Ошибка начисления");
        } finally {
            setAccruing(false);
        }
    };

    if (loading) {
        return (
            <TabContent>
                <div className="text-sm text-muted-foreground">Загрузка...</div>
            </TabContent>
        );
    }

    if (!profile) {
        return (
            <TabContent centerWhenEmpty isEmpty>
                <EmptyState title="Нет данных" description="Профиль лояльности не найден для этого пользователя." />
            </TabContent>
        );
    }

    return (
        <TabContent>
            {/* Profile Section */}
            <div className="space-y-1">
                <FieldRow label="Баланс баллов">
                    <Input value={String(profile.pointsBalance ?? 0)} disabled />
                </FieldRow>
                <FieldRow label="Уровень">
                    <Input value={profile.level || "—"} disabled />
                </FieldRow>
                <FieldRow label="Теги">
                    <Input value={profile.tags?.length ? profile.tags.join(", ") : "—"} disabled />
                </FieldRow>
                <FieldRow label="Скидка (стаж)">
                    <Input value={`${profile.discount ?? 0}%`} disabled />
                </FieldRow>
                <FieldRow label="Мотивационная скидка">
                    <Input value={`${profile.motivationDiscount ?? 0}%`} disabled />
                </FieldRow>
                <FieldRow label="Итого скидка">
                    <Input value={`${profile.totalDiscount ?? 0}%`} disabled />
                </FieldRow>
            </div>

            {/* Admin Section - Points & Transactions */}
            <AccessGate capability={"system:root" as Permission} fallback={null}>
                <div className="mt-6 pt-6 border-t border-border/40">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                            Управление баллами
                        </div>
                        <Button size="s" onClick={() => setShowAccrueModal(true)}>
                            Начислить баллы
                        </Button>
                    </div>

                    {/* Monthly Summary */}
                    {monthlyPoints && (
                        <div className="rounded-lg border border-border/40 bg-muted/20 p-4 mb-4">
                            <div className="text-xs text-muted-foreground mb-2">
                                Баллы за текущий месяц ({monthlyPoints.month}/{monthlyPoints.year})
                            </div>
                            <div className="flex gap-6">
                                <div>
                                    <span className="text-2xl font-bold">{monthlyPoints.totalPoints}</span>
                                    <span className="text-sm text-muted-foreground ml-1">баллов</span>
                                </div>
                                <div>
                                    <span className="text-lg">{monthlyPoints.transactionCount}</span>
                                    <span className="text-sm text-muted-foreground ml-1">транзакций</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Previous Month Summary - for motivational testing */}
                    {prevMonthPoints && (
                        <div className="rounded-lg border border-border/40 bg-amber-500/10 p-4 mb-4">
                            <div className="text-xs text-muted-foreground mb-2">
                                Баллы за прошлый месяц ({prevMonthPoints.month}/{prevMonthPoints.year})
                                <span className="ml-2 text-amber-600 text-[10px] uppercase font-semibold">для пересчёта</span>
                            </div>
                            <div className="flex gap-6">
                                <div>
                                    <span className="text-2xl font-bold">{prevMonthPoints.totalPoints}</span>
                                    <span className="text-sm text-muted-foreground ml-1">баллов</span>
                                </div>
                                <div>
                                    <span className="text-lg">{prevMonthPoints.transactionCount}</span>
                                    <span className="text-sm text-muted-foreground ml-1">транзакций</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Transactions Table */}
                    <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                        История начислений
                    </div>

                    {transactionsLoading ? (
                        <div className="text-sm text-muted-foreground">Загрузка...</div>
                    ) : transactions.length === 0 ? (
                        <div className="text-sm text-muted-foreground">Нет транзакций</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border/40">
                                        <th className="text-left py-2 px-2 font-medium text-muted-foreground">Дата</th>
                                        <th className="text-right py-2 px-2 font-medium text-muted-foreground">Сумма</th>
                                        <th className="text-left py-2 px-2 font-medium text-muted-foreground">Источник</th>
                                        <th className="text-left py-2 px-2 font-medium text-muted-foreground">Описание</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactions.map((tx) => (
                                        <tr key={tx.id} className="border-b border-border/20 hover:bg-muted/10">
                                            <td className="py-2 px-2 whitespace-nowrap">
                                                {new Date(tx.createdAt).toLocaleDateString("ru-RU", {
                                                    day: "2-digit",
                                                    month: "2-digit",
                                                    year: "2-digit",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                })}
                                            </td>
                                            <td className={cn("py-2 px-2 text-right font-mono", tx.amount > 0 ? "text-green-500" : "text-red-500")}>
                                                {tx.amount > 0 ? "+" : ""}{tx.amount}
                                            </td>
                                            <td className="py-2 px-2">{tx.source}</td>
                                            <td className="py-2 px-2 max-w-[200px] truncate" title={tx.description || ""}>
                                                {tx.description || "—"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </AccessGate>

            {/* Accrue Modal */}
            {showAccrueModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAccrueModal(false)}>
                    <div
                        className="bg-card border border-border rounded-xl p-6 w-full max-w-md shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="text-lg font-semibold mb-4">Начислить баллы</div>
                        <div className="space-y-4">
                            <FieldRow label="Сумма баллов" required>
                                <Input
                                    type="number"
                                    value={accrueAmount}
                                    onUpdate={setAccrueAmount}
                                    placeholder="100"
                                />
                            </FieldRow>
                            <FieldRow label="Тип начисления" required>
                                <Select
                                    value={accrueSourceType}
                                    onChange={setAccrueSourceType}
                                    options={SOURCE_TYPE_OPTIONS}
                                    placeholder="Выберите тип"
                                />
                            </FieldRow>
                            <FieldRow label="Описание">
                                <Input
                                    value={accrueDesc}
                                    onUpdate={setAccrueDesc}
                                    placeholder="Причина начисления"
                                />
                            </FieldRow>
                            <div className="flex items-center gap-2 mt-2">
                                <input
                                    type="checkbox"
                                    id="backdate-checkbox"
                                    checked={accrueBackdated}
                                    onChange={(e) => setAccrueBackdated(e.target.checked)}
                                    className="h-4 w-4 rounded border-border"
                                />
                                <label htmlFor="backdate-checkbox" className="text-sm text-muted-foreground cursor-pointer">
                                    За прошлый месяц (для теста мотивации)
                                </label>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <Button view="flat" onClick={() => setShowAccrueModal(false)}>
                                Отмена
                            </Button>
                            <Button onClick={handleAccrue} disabled={accruing}>
                                {accruing ? "Начисление..." : "Начислить"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </TabContent>
    );
}
