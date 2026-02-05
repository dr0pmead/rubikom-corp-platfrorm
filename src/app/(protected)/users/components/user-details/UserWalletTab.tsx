"use client";

import React, { useEffect, useRef, useState } from "react";
import type { UserListItem } from "../UsersTable/types";
import { getWalletSummary } from "@/lib/users/api/wallet";
import type { WalletSummaryResponse } from "@/lib/users/api/types";
import { Button, Icon } from "@gravity-ui/uikit";
import { ArrowRotateRight } from "@gravity-ui/icons";

export function UserWalletTab({
  open,
  active,
  user,
}: {
  open: boolean;
  active: boolean;
  user: UserListItem | null;
}) {
  const abortRef = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [wallet, setWallet] = useState<WalletSummaryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadWallet(signal?: AbortSignal) {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getWalletSummary(user.userId, signal);
      if (signal?.aborted) return;
      setWallet(res);
    } catch (e) {
      if (signal?.aborted) return;
      setError(e instanceof Error ? e.message : "Не удалось загрузить кошелёк");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    if (!open || !active || !user) return;
    abortRef.current?.abort("New Request");
    const controller = new AbortController();
    abortRef.current = controller;
    void loadWallet(controller.signal);
    return () => controller.abort("Unmounted");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, user?.userId]);

  if (!user) return null;

  return (
    <div className="h-full flex flex-col">
      <div className="flex-none px-6 py-5 border-b border-border/40 flex items-center justify-between bg-background">
        <div>
          <h3 className="text-lg font-bold tracking-tight text-foreground">Кошелёк</h3>
          <p className="text-[13px] text-muted-foreground mt-1">
            Баланс и последние операции.
          </p>
        </div>
        <Button
          view="flat"
          size="l"
          onClick={() => void loadWallet()}
          className="text-muted-foreground hover:text-foreground"
          title="Обновить"
        >
          <Icon data={ArrowRotateRight} size={18} />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
        {loading && <div className="text-sm text-muted-foreground">Загрузка...</div>}
        {error && <div className="text-sm text-red-500">{error}</div>}
        {!loading && !error && !wallet && (
          <div className="text-sm text-muted-foreground">Кошелёк не найден.</div>
        )}
        {!loading && !error && wallet && (
          <div className="grid gap-6 max-w-3xl">
            <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
              <div className="text-xs text-muted-foreground">Текущий баланс</div>
              <div className="text-2xl font-semibold mt-2">{wallet.balance}</div>
            </div>

            <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
              <div className="text-sm font-medium mb-3">Последние операции</div>
              {wallet.history?.length ? (
                <div className="space-y-3">
                  {wallet.history.slice(0, 10).map((item) => (
                    <div key={item.operationId} className="flex items-center justify-between text-sm">
                      <div>
                        <div className="font-medium">{item.amount}</div>
                        <div className="text-xs text-muted-foreground">
                          {item.description || item.source || item.status}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground text-right">
                        <div>{item.status}</div>
                        <div>{item.createdAt || "—"}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">История пуста.</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
