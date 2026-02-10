"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Loader2, RefreshCw } from "lucide-react";
import { fetchMe } from "@/lib/auth/me";
import { issueQrToken } from "@/lib/users/api/qr";
import { realtime } from "@/lib/realtime/client";
import { Button } from "@/components/rplus-ui/Button";
import { toast } from "@/lib/toast";

type ScanEventState = {
  status: "idle" | "success" | "failed";
  message?: string;
  at?: string;
};

export default function MobileQrPage() {
  const [userId, setUserId] = useState("");
  const [qrToken, setQrToken] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(false);
  const [scanState, setScanState] = useState<ScanEventState>({ status: "idle" });

  const qrValue = useMemo(() => qrToken.trim(), [qrToken]);

  const issueToken = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const res = await issueQrToken(userId);
      setQrToken(res.token ?? "");
      setExpiresAt(res.expiresAt);
      setScanState({ status: "idle" });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate QR");
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    fetchMe()
      .then((me) => {
        if (!active) return;
        if (!me.id) {
          window.location.href = "/login";
          return;
        }
        setUserId(me.id);
      })
      .catch(() => {
        if (!active) return;
        window.location.href = "/login";
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
    void issueToken();
  }, [userId, issueToken]);

  useEffect(() => {
    realtime.connect();

    const handleRealtimeEvent = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        | { type?: string; payload?: any }
        | undefined;
      if (!detail?.type) return;
      if (detail.type === "users.qr.updated") {
        void issueToken();
        return;
      }
      if (!detail.type.startsWith("integration.scan.")) return;

      const rawPayload = detail.payload ?? {};
      const payload = rawPayload.Payload ?? rawPayload.payload ?? rawPayload;
      const eventUserId = payload?.UserId ?? payload?.userId;

      if (eventUserId && userId && String(eventUserId) !== String(userId)) {
        return;
      }

      if (detail.type === "integration.scan.succeeded.v1") {
        setScanState({
          status: "success",
          message: payload?.Status ?? "Scan success",
          at: payload?.OccurredAt ?? new Date().toISOString(),
        });
      } else if (detail.type === "integration.scan.failed.v1") {
        setScanState({
          status: "failed",
          message: payload?.Error ?? "Scan failed",
          at: payload?.OccurredAt ?? new Date().toISOString(),
        });
      } else {
        setScanState({
          status: "success",
          message: "Scan updated",
          at: new Date().toISOString(),
        });
      }

      void issueToken();
    };

    const handleInvalidate = (event: Event) => {
      const detail = (event as CustomEvent).detail as { target?: string } | undefined;
      if (detail?.target === "users.qr") {
        void issueToken();
      }
    };

    window.addEventListener("rplus:event", handleRealtimeEvent);
    window.addEventListener("rplus:invalidate", handleInvalidate);
    return () => {
      window.removeEventListener("rplus:event", handleRealtimeEvent);
      window.removeEventListener("rplus:invalidate", handleInvalidate);
      realtime.disconnect();
    };
  }, [issueToken, userId]);

  return (
    <div className="min-h-screen w-full bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-8">
        <div className="rounded-2xl border border-border/50 bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold">QR Generation</h1>
              <p className="text-xs text-foreground/60">Show this QR to scan.</p>
            </div>
            <Button
              view="flat"
              size="s"
              onClick={issueToken}
              disabled={isLoading || !userId}
            >
              <RefreshCw className="h-3 w-3" />
            </Button>
          </div>

          <div className="mt-6 flex flex-col items-center gap-4">
            {qrValue ? (
              <div className="rounded-xl border border-border/60 bg-background p-3">
                <QRCodeCanvas value={qrValue} size={220} />
              </div>
            ) : (
              <div className="flex h-[220px] w-[220px] items-center justify-center rounded-xl border border-border/50 bg-background">
                <Loader2 className="h-5 w-5 animate-spin text-foreground/60" />
              </div>
            )}

            <div className="w-full rounded-lg border border-border/50 bg-background px-3 py-2 text-[11px] text-foreground/70">
              {qrValue || "Generating token..."}
            </div>

            {expiresAt ? (
              <div className="text-[11px] text-foreground/50">Expires: {expiresAt}</div>
            ) : null}
          </div>

          <div className="mt-6 rounded-lg border border-border/40 bg-background px-3 py-2">
            <div className="text-[11px] uppercase tracking-[0.12em] text-foreground/50">
              Scan status
            </div>
            <div className="mt-2 text-sm">
              {scanState.status === "idle" && (
                <span className="text-foreground/70">Waiting for scan…</span>
              )}
              {scanState.status === "success" && (
                <span className="text-emerald-400">
                  Success {scanState.message ? `• ${scanState.message}` : ""}
                </span>
              )}
              {scanState.status === "failed" && (
                <span className="text-amber-400">
                  Failed {scanState.message ? `• ${scanState.message}` : ""}
                </span>
              )}
            </div>
            {scanState.at ? (
              <div className="mt-1 text-[11px] text-foreground/40">
                {scanState.at}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
