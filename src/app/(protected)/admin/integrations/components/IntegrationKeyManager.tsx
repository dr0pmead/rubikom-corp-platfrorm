"use client";

import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { Icon } from "@gravity-ui/uikit";
import { Key, Plus, TrashBin, ArrowRotateRight, Eye, EyeSlash, Copy } from "@gravity-ui/icons";
import {
    getIntegrationKeys,
    IntegrationApiKeyItem,
    revokeIntegrationApiKey,
    rotateIntegrationApiKey,
    createIntegrationApiKey
} from "@/lib/integration/api";
import { Button } from "@/components/rplus-ui/Button";
import { cn } from "@/lib/utils";
import {
    MotionDialog,
    MotionDialogContent,
    MotionDialogDescription,
    MotionDialogHeader,
    MotionDialogTitle,
} from "@/components/ui/motion-dialog";

interface IntegrationKeyManagerProps {
    partnerId: string;
    canIssueKey?: boolean;
    issueBlockedReason?: string;
}

export function IntegrationKeyManager({ partnerId, canIssueKey = true, issueBlockedReason }: IntegrationKeyManagerProps) {
    const [keys, setKeys] = useState<IntegrationApiKeyItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Actions State
    const [isRotating, setIsRotating] = useState<string | null>(null);
    const [isRevoking, setIsRevoking] = useState<string | null>(null);
    const [isCreating, setIsCreating] = useState(false);

    // Dialogs
    const [showSecretDialog, setShowSecretDialog] = useState<{ open: boolean; key: string; secret: string }>({ open: false, key: "", secret: "" });

    const fetchKeys = async () => {
        setIsLoading(true);
        try {
            const res = await getIntegrationKeys(partnerId);
            setKeys(res.items);
        } catch (error) {
            toast.error("Не удалось загрузить ключи API");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchKeys();
    }, [partnerId]);

    const handleCreateKey = async () => {
        setIsCreating(true);
        try {
            const res = await createIntegrationApiKey({ partnerId, environment: "Live" });
            if (res.ok) {
                toast.success("Новый ключ создан");
                setShowSecretDialog({ open: true, key: res.data.key, secret: res.data.secret });
                fetchKeys();
            } else {
                toast.error(res.error || "Ошибка создания ключа");
            }
        } catch (e) {
            toast.error("Ошибка при создании ключа");
        } finally {
            setIsCreating(false);
        }
    };

    const handleRotate = async (keyId: string) => {
        if (!confirm("Вы уверены? Старый ключ перестанет работать сразу после ротации.")) return;

        setIsRotating(keyId);
        try {
            const res = await rotateIntegrationApiKey(keyId);
            if (res.ok) {
                toast.success("Ключ обновлен");
                setShowSecretDialog({ open: true, key: res.data.key, secret: res.data.secret });
                fetchKeys();
            } else {
                toast.error(res.error || "Ошибка ротации");
            }
        } finally {
            setIsRotating(null);
        }
    };

    const handleRevoke = async (keyId: string) => {
        if (!confirm("Вы уверены? Ключ будет безвозвратно удален и доступ прекратится.")) return;

        setIsRevoking(keyId);
        try {
            const res = await revokeIntegrationApiKey(keyId);
            if (res.ok) {
                toast.success("Ключ отозван");
                fetchKeys();
            } else {
                toast.error(res.error || "Ошибка удаления");
            }
        } finally {
            setIsRevoking(null);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("Скопировано в буфер обмена");
    };

    if (isLoading) {
        return <div className="p-12 text-center text-muted-foreground">Загрузка ключей...</div>;
    }

    return (
        <div className="p-8 h-full overflow-y-auto">
            <div className="w-full space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-semibold text-foreground">API Ключ</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                            {keys.length > 0
                                ? "Активный ключ доступа для этой интеграции."
                                : "Интеграция не активна. Создайте ключ для начала работы."}
                        </p>
                    </div>
                </div>

                <div className="space-y-4">
                    {keys.length === 0 ? (
                        <div className="p-8 text-center text-muted-foreground bg-[var(--rplus-input-bg-base)] rounded-[8px] border border-dashed border-border/50">
                            <div className="flex justify-center mb-4">
                                <div className="p-3 bg-secondary rounded-full">
                                    <Icon data={Key} size={24} className="opacity-50" />
                                </div>
                            </div>
                            <h4 className="text-foreground font-medium mb-1">Ключ не создан</h4>
                            <p className="text-sm opacity-70 mb-6">Для работы интеграции необходим API ключ.</p>
                            {!canIssueKey && (
                                <div className="mb-6 rounded-[8px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-left text-[12px] text-amber-200">
                                    {issueBlockedReason || "Необходимо настроить поля ответа для /scan, чтобы выдать ключ."}
                                </div>
                            )}

                            <Button size="l" view="action" onClick={handleCreateKey} disabled={isCreating || !canIssueKey}>
                                <Icon data={Plus} size={16} />
                                <span className="ml-2">Сгенерировать ключ</span>
                            </Button>
                        </div>
                    ) : (
                        keys.slice(0, 1).map((item) => (
                            <div key={item.id} className="p-4 flex items-center justify-between rounded-[8px] bg-[var(--rplus-input-bg-base)] border border-border/50 transition-colors group">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-3">
                                        <div className="font-mono text-sm font-semibold text-[var(--rplus-input-text)]">
                                            {item.prefix}••••••••••••••••
                                        </div>
                                        <div className={cn(
                                            "text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-secondary/50 text-muted-foreground"
                                        )}>
                                            {item.status || "Активен"}
                                        </div>
                                        {item.environment && (
                                            <div className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-secondary/50 text-muted-foreground">
                                                {item.environment}
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-[11px] text-muted-foreground flex gap-4 pt-0.5 opacity-60">
                                        <span>Создан: {new Date(item.createdAt!).toLocaleDateString()}</span>
                                        {item.lastUsedAt && <span>Использован: {new Date(item.lastUsedAt).toLocaleString()}</span>}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        size="m"
                                        view="outlined"
                                        onClick={() => handleRotate(item.id)}
                                        disabled={isRotating === item.id}
                                        title="Перевыпустить ключ"
                                    >
                                        <Icon data={ArrowRotateRight} size={16} />
                                        <span className="ml-2">Перевыпустить</span>
                                    </Button>
                                    {/* Key Deletion is disabled by policy */}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Secret Display Dialog */}
            <MotionDialog open={showSecretDialog.open} onOpenChange={(open) => setShowSecretDialog(prev => ({ ...prev, open }))}>
                <MotionDialogContent className="max-w-[520px]">
                    <MotionDialogHeader>
                        <MotionDialogTitle>Ключ API создан</MotionDialogTitle>
                        <MotionDialogDescription>
                            Сохраните этот секретный ключ сейчас. Вы не сможете увидеть его снова.
                        </MotionDialogDescription>
                    </MotionDialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase text-muted-foreground">ID Публичного Ключа (Public Key)</label>
                            <div className="flex gap-2">
                                <code className="flex-1 p-3 bg-secondary rounded-lg font-mono text-sm border border-border/50">
                                    {showSecretDialog.key}
                                </code>
                                <Button view="outlined" onClick={() => copyToClipboard(showSecretDialog.key)}>
                                    <Icon data={Copy} />
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase text-emerald-600 dark:text-emerald-500">Секретный ключ (Сохраните сейчас)</label>
                            <div className="flex gap-2">
                                <code className="flex-1 p-3 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-lg font-mono text-sm border border-emerald-500/20 break-all">
                                    {showSecretDialog.secret}
                                </code>
                                <Button view="outlined" className="border-emerald-500/20 text-emerald-600 hover:bg-emerald-50" onClick={() => copyToClipboard(showSecretDialog.secret)}>
                                    <Icon data={Copy} />
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <Button view="action" onClick={() => setShowSecretDialog(prev => ({ ...prev, open: false }))}>
                            Я сохранил ключ
                        </Button>
                    </div>
                </MotionDialogContent>
            </MotionDialog>
        </div >
    );
}
