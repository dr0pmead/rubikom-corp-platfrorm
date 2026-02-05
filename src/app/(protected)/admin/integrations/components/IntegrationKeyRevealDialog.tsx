"use client";

import { useState } from "react";
import { toast } from "@/lib/toast";
import { Copy, Check, FileArrowDown } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import {
  MotionDialog,
  MotionDialogContent,
  MotionDialogHeader,
  MotionDialogTitle,
  MotionDialogDescription,
} from "@/components/ui/motion-dialog";
import { Button } from "@/components/rplus-ui/Button";

interface IntegrationKeyRevealDialogProps {
  open: boolean;
  apiKey: string;
  apiSecret?: string;
  integrationId?: string;
  integrationName?: string;
  onClose: () => void;
}

export function IntegrationKeyRevealDialog({
  open,
  apiKey,
  apiSecret,
  integrationId,
  integrationName,
  onClose,
}: IntegrationKeyRevealDialogProps) {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const copyToClipboard = async (text: string, setCopied: (value: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Скопировано");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Не удалось скопировать");
    }
  };

  const handleExportJson = () => {
    const payload = {
      integration: {
        id: integrationId ?? null,
        name: integrationName ?? null,
      },
      apiKey,
      apiSecret: apiSecret ?? null,
      exportedAt: new Date().toISOString(),
    };

    const safeName = (integrationName ?? "integration").toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
    const fileName = `${safeName}-${integrationId ?? "key"}.json`;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <MotionDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <MotionDialogContent className="max-w-[480px]">
        <MotionDialogHeader>
          <MotionDialogTitle>Ключ доступа создан</MotionDialogTitle>
          <MotionDialogDescription>
            Этот секрет <strong>не будет показан снова</strong>. Сохраните его в безопасном месте.
          </MotionDialogDescription>
        </MotionDialogHeader>

        <div className="px-6 py-6 space-y-5">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">Публичный ключ (ID)</label>
            <div className="flex gap-2">
              <div className="flex-1 bg-secondary/50 border border-border/40 rounded-[8px] px-3 py-2.5 font-mono text-[13px] text-foreground break-all leading-tight">
                {apiKey}
              </div>
              <Button
                view="outlined"
                size="l"
                className="shrink-0 aspect-square w-[42px] px-0"
                onClick={() => copyToClipboard(apiKey, setCopiedKey)}
                title="Скопировать"
              >
                <Icon data={copiedKey ? Check : Copy} className={copiedKey ? "text-emerald-500" : "text-muted-foreground"} />
              </Button>
            </div>
          </div>

          {apiSecret && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-500 flex items-center gap-2">
                <span>Секретный ключ</span>
                <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-[4px] text-[9px]">
                  СОХРАНИТЕ
                </span>
              </label>
              <div className="flex gap-2">
                <div className="flex-1 bg-emerald-500/5 border border-emerald-500/20 rounded-[8px] px-3 py-2.5 font-mono text-[13px] text-emerald-900 dark:text-emerald-100 break-all leading-tight shadow-sm">
                  {apiSecret}
                </div>
                <Button
                  view="outlined"
                  size="l"
                  className="shrink-0 aspect-square w-[42px] px-0 border-emerald-500/30 hover:border-emerald-500/50 hover:bg-emerald-500/10"
                  onClick={() => copyToClipboard(apiSecret, setCopiedSecret)}
                  title="Скопировать секретный ключ"
                >
                  <Icon data={copiedSecret ? Check : Copy} className={copiedSecret ? "text-emerald-600" : "text-emerald-600/80"} />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 pb-6 pt-2 flex items-center justify-between border-t border-border/40 mt-2 bg-muted/20 -mx-6 mb-[-24px] rounded-b-[inherit]">
          <Button view="flat" size="l" onClick={handleExportJson} className="text-muted-foreground hover:text-foreground">
            <Icon data={FileArrowDown} className="mr-2 opacity-70" />
            <span className="text-[13px]">Скачать JSON</span>
          </Button>

          <Button view="action" size="l" onClick={onClose} className="px-8 font-semibold shadow-md shadow-primary/20">
            Готово, сохранено
          </Button>
        </div>
      </MotionDialogContent>
    </MotionDialog>
  );
}
