"use client";

import { useCallback, useEffect, useState } from "react";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { TabContent } from "@/components/rplus-ui/TabContent";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { FieldRow } from "@/components/rplus-ui/FieldRow";
import { Input } from "@/components/rplus-ui/Input";
import { Button } from "@/components/rplus-ui/Button";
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

interface LoyaltyTabProps {
    userId: string;
}

export function LoyaltyTab({ userId }: LoyaltyTabProps) {
    const [profile, setProfile] = useState<LoyaltyProfileResponse | null>(null);
    const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
    const [monthlyPoints, setMonthlyPoints] = useState<MonthlyPointsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [transactionsLoading, setTransactionsLoading] = useState(false);

    // Accrual modal state
    const [showAccrueModal, setShowAccrueModal] = useState(false);
    const [accrueAmount, setAccrueAmount] = useState("");
    const [accrueDesc, setAccrueDesc] = useState("");
    const [accruing, setAccruing] = useState(false);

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
            const [txData, mpData] = await Promise.all([
                getLoyaltyTransactions(userId, { pageSize: 20 }),
                getMonthlyPoints(userId, new Date().getFullYear(), new Date().getMonth() + 1),
            ]);
            setTransactions(txData.transactions);
            setMonthlyPoints(mpData);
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
            const result = await accruePoints({
                userId,
                amount,
                description: accrueDesc || undefined,
                source: "admin_manual",
                sourceType: "manual",
                sourceCategory: "admin",
            });

            if (result.success) {
                toast.success(`Начислено ${amount} баллов`);
                setShowAccrueModal(false);
                setAccrueAmount("");
                setAccrueDesc("");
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
            <AccessGate capability="system:root" fallback={null}>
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
                            <FieldRow label="Описание">
                                <Input
                                    value={accrueDesc}
                                    onUpdate={setAccrueDesc}
                                    placeholder="Причина начисления"
                                />
                            </FieldRow>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setShowAccrueModal(false)}>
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
