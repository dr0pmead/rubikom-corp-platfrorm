"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { getIntegrationKeys, scanIntegration } from "@/lib/integration/api";
import { issueQrToken } from "@/lib/users/api/qr";
import { apiJson } from "@/lib/api/http";
import { useIntegrations } from "../hooks/useIntegrations";
import { useTranslation } from "@/components/providers/i18n-provider";

interface UserOption {
  id: string;
  label: string;
}

export default function IntegrationScanTestPage() {
  const { integrations } = useIntegrations();
  const { text } = useTranslation();

  const [users, setUsers] = useState<UserOption[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userId, setUserId] = useState<string>("");

  const [integrationId, setIntegrationId] = useState<string>("");
  const [integrationKeys, setIntegrationKeys] = useState<any[]>([]);
  const [selectedKeyId, setSelectedKeyId] = useState<string>("");
  const [keysLoading, setKeysLoading] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [qrToken, setQrToken] = useState("");
  const [scanContext, setScanContext] = useState<string>("");
  const [contextId, setContextId] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [deviceType, setDeviceType] = useState("");
  const [signature, setSignature] = useState("");
  const [signatureTimestamp, setSignatureTimestamp] = useState("");
  const [traceId, setTraceId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);

  // OTP State
  const [otpCode, setOtpCode] = useState<string>("");
  const [otpExpiry, setOtpExpiry] = useState<number>(0);
  const [otpLoading, setOtpLoading] = useState(false);

  // Cross-tab sync via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("rplus:scan-test");

    const handleMessage = (e: MessageEvent) => {
      const { type, payload } = e.data ?? {};
      if (type === "otp:generated" && payload?.userId === userId) {
        setOtpCode(payload.code);
        setOtpExpiry(payload.expiresIn || 60);
      }
      if (type === "qr:generated" && payload?.userId === userId) {
        setQrToken(payload.token);
      }
    };

    channel.addEventListener("message", handleMessage);
    return () => {
      channel.removeEventListener("message", handleMessage);
      channel.close();
    };
  }, [userId]);

  const integrationOptions = useMemo(
    () =>
      integrations.map((item) => ({
        value: item.id,
        label: item.title,
      })),
    [integrations],
  );

  const userOptions = useMemo(
    () =>
      users.map((item) => ({
        value: item.id,
        label: item.label,
      })),
    [users],
  );

  const selectedIntegration = useMemo(
    () => integrations.find((item) => item.id === integrationId) ?? null,
    [integrations, integrationId],
  );

  const scanReadiness = useMemo(() => {
    if (!selectedIntegration) {
      return { ok: false, reason: text("integrations", "not_found_desc") };
    }
    if (!selectedIntegration.isDiscountPartner) {
      return { ok: false, reason: text("integrations", "scan_partner_only") };
    }
    if (selectedIntegration.discountPartner === null || selectedIntegration.discountPartner === undefined) {
      return { ok: false, reason: text("integrations", "details_discount_partner_required") };
    }
    return { ok: true, reason: "" };
  }, [selectedIntegration, text]);

  const keyOptions = useMemo(() => {
    return integrationKeys.map((item) => {
      const prefix = item.prefix ?? item.Prefix ?? "";
      const status = item.status ?? item.Status ?? "";
      const label = prefix ? `${prefix} ${status ? `- ${status}` : ""} `.trim() : item.id ?? item.Id;
      return {
        value: item.id ?? item.Id ?? "",
        label: label || text("integrations", "key_label"),
      };
    });
  }, [integrationKeys, text]);

  useEffect(() => {
    let active = true;
    setUsersLoading(true);
    apiJson<{ items?: any[] }>("/api/users?pageNumber=1&pageSize=50", { method: "GET" })
      .then((res) => {
        if (!active) return;
        const items = res.items ?? [];
        const mapped = items
          .map((u) => {
            const id = u.userId ?? u.id ?? u.Id;
            if (!id) return null;
            const fullName = [u.lastName, u.firstName, u.middleName].filter(Boolean).join(" ");
            const label = fullName || u.login || u.email || id;
            return { id: String(id), label: String(label) };
          })
          .filter(Boolean) as UserOption[];
        setUsers(mapped);
      })
      .catch(() => {
        if (!active) return;
        setUsers([]);
      })
      .finally(() => {
        if (!active) return;
        setUsersLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (userId) return;
    if (!users.length) return;
    setUserId(users[0].id);
  }, [userId, users]);

  useEffect(() => {
    let active = true;
    if (!integrationId) {
      setIntegrationKeys([]);
      setSelectedKeyId("");
      return;
    }

    setKeysLoading(true);
    getIntegrationKeys(integrationId)
      .then((res) => {
        if (!active) return;
        const items = (res.items ?? []) as any[];
        setIntegrationKeys(items);
        if (items.length === 1) {
          const first = items[0];
          const keyValue = first.key ?? first.Key ?? "";
          setSelectedKeyId(first.id ?? first.Id ?? "");
          if (keyValue) {
            setApiKey(String(keyValue));
          }
        }
      })
      .catch(() => {
        if (!active) return;
        setIntegrationKeys([]);
      })
      .finally(() => {
        if (!active) return;
        setKeysLoading(false);
      });

    return () => {
      active = false;
    };
  }, [integrationId]);

  useEffect(() => {
    if (!integrationId) return;
    if (!apiKey) return;
    try {
      localStorage.setItem(`rplus.integrationKey.${integrationId}`, apiKey);
    } catch {
      // ignore storage errors
    }
  }, [integrationId, apiKey]);

  useEffect(() => {
    if (!integrationId) return;
    if (apiKey) return;
    try {
      const cached = localStorage.getItem(`rplus.integrationKey.${integrationId}`);
      if (cached) setApiKey(cached);
    } catch {
      // ignore storage errors
    }
  }, [integrationId]);

  useEffect(() => {
    if (!integrationId) return;
    if (scanContext) return;
    if (selectedIntegration?.accessLevel === "system") {
      setScanContext("mp");
      setDeviceType((current) => current || "mp");
      return;
    }
    if (selectedIntegration?.isDiscountPartner) {
      setScanContext("partner");
    }
  }, [integrationId, scanContext, selectedIntegration, deviceType]);

  useEffect(() => {
    if (!integrationId) return;
    if (!contextId) {
      setContextId(`ctx-${integrationId.slice(0, 8)}`);
    }
    if (!deviceId) {
      setDeviceId(`dev-${integrationId.slice(0, 8)}`);
    }
  }, [integrationId, contextId, deviceId]);

  useEffect(() => {
    if (signatureTimestamp) return;
    setSignatureTimestamp(String(Math.floor(Date.now() / 1000)));
  }, [signatureTimestamp]);

  useEffect(() => {
    if (traceId) return;
    const next =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `trace-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
    setTraceId(next);
  }, [traceId]);

  // OTP Countdown Timer
  useEffect(() => {
    if (otpExpiry <= 0) return;
    const timer = setInterval(() => {
      setOtpExpiry((prev) => {
        if (prev <= 1) {
          setOtpCode("");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [otpExpiry]);

  // Load existing OTP when user is selected
  useEffect(() => {
    if (!userId) {
      setOtpCode("");
      setOtpExpiry(0);
      return;
    }

    const loadExistingOtp = async () => {
      try {
        const res = await fetch(`/api/partners/otp/${userId}`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.code && data.expiresInSeconds > 0) {
            setOtpCode(data.code);
            setOtpExpiry(data.expiresInSeconds);
          }
        }
      } catch {
        // No existing OTP, that's fine
      }
    };

    void loadExistingOtp();
  }, [userId]);

  // Generate OTP when user is selected
  const handleGenerateOtp = useCallback(async () => {
    if (!userId) return;
    setOtpLoading(true);
    try {
      const res = await apiJson<{ code: string; expiresInSeconds: number }>(
        "/api/partners/otp/generate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }
      );
      setOtpCode(res.code);
      setOtpExpiry(res.expiresInSeconds || 60);
      toast.success("OTP сгенерирован");
      // Dispatch event for cross-tab sync
      window.dispatchEvent(new CustomEvent("rplus:otp:generated", {
        detail: { userId, code: res.code, expiresIn: res.expiresInSeconds }
      }));
      // Broadcast to other tabs
      if (typeof BroadcastChannel !== "undefined") {
        const bc = new BroadcastChannel("rplus:scan-test");
        bc.postMessage({ type: "otp:generated", payload: { userId, code: res.code, expiresIn: res.expiresInSeconds } });
        bc.close();
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Не удалось сгенерировать OTP");
      setOtpCode("");
      setOtpExpiry(0);
    } finally {
      setOtpLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!integrationId) return;
    if (qrToken) return;
    if (!userId) return;
    void handleIssueToken();
  }, [integrationId, qrToken, userId]);

  const handleIssueToken = async () => {
    if (!userId) {
      toast.error(text("integrations", "error_user_required"));
      return;
    }
    try {
      const res = await issueQrToken(userId);
      setQrToken(res.token ?? "");
      toast.success(text("integrations", "qr_token_created"));
      // Dispatch event for cross-tab sync
      window.dispatchEvent(new CustomEvent("rplus:qr:generated", {
        detail: { userId, token: res.token }
      }));
      // Broadcast to other tabs
      if (typeof BroadcastChannel !== "undefined") {
        const bc = new BroadcastChannel("rplus:scan-test");
        bc.postMessage({ type: "qr:generated", payload: { userId, token: res.token } });
        bc.close();
      }
    } catch (e: any) {
      toast.error(e?.message ?? text("integrations", "error_qr"));
    }
  };

  const handleScan = async () => {
    if (!scanReadiness.ok) {
      toast.error(scanReadiness.reason);
      return;
    }
    if (!apiKey.trim()) {
      toast.error(text("integrations", "error_api_key"));
      return;
    }
    if (!qrToken.trim()) {
      toast.error(text("integrations", "error_qr"));
      return;
    }

    setIsLoading(true);
    setResponse(null);
    try {
      const result = await scanIntegration({
        qrToken: qrToken.trim(),
        apiKey: apiKey.trim(),
        signature: signature.trim() || undefined,
        signatureTimestamp: signatureTimestamp.trim() || undefined,
        contextHeaders: {
          scanContext: scanContext.trim() || undefined,
          contextId: contextId.trim() || undefined,
          deviceId: deviceId.trim() || undefined,
          deviceType: deviceType.trim() || undefined,
          traceId: traceId.trim() || undefined,
        },
      });

      if (!result.ok) {
        setResponse(result.error ?? { error: "scan_failed" });
        toast.error(text("integrations", "scan_failed"));
        return;
      }

      setResponse(result.data);
      toast.success(text("integrations", "scan_success"));
    } catch (e: any) {
      toast.error(e?.message ?? text("integrations", "error_scan"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageShell
        title={text("integrations", "scan_title")}
        description={text("integrations", "scan_desc")}
        actions={
          <div className="flex items-center gap-2">
            <Button view="flat" onClick={handleIssueToken}>
              {text("integrations", "generate_qr")}
            </Button>
            <Button onClick={handleScan} disabled={isLoading || !scanReadiness.ok}>
              {isLoading ? text("integrations", "scanning") : text("integrations", "scan_button")}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6 p-6">
          {!scanReadiness.ok && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[12px] text-amber-200">
              {scanReadiness.reason}
            </div>
          )}

          {/* QR Code & OTP Display Block */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* QR Code */}
            {qrToken && (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/40 bg-surface p-6">
                <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {text("integrations", "qr_code_label") || "QR-код для сканирования"}
                </div>
                <div className="rounded-xl bg-white p-4">
                  <QRCodeSVG
                    value={qrToken}
                    size={200}
                    level="H"
                    includeMargin={false}
                  />
                </div>
                <div className="text-center text-[10px] text-muted-foreground max-w-[200px] break-all">
                  {qrToken.slice(0, 40)}...
                </div>
              </div>
            )}

            {/* OTP Code Display */}
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/40 bg-surface p-6">
              <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                OTP-код (6 цифр)
              </div>
              {otpCode ? (
                <>
                  <div className="flex items-center gap-1">
                    {otpCode.split("").map((digit, idx) => (
                      <div
                        key={idx}
                        className="w-12 h-14 flex items-center justify-center rounded-lg bg-zinc-800 border border-zinc-700 text-2xl font-mono font-bold text-white"
                      >
                        {digit}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className={`w-2 h-2 rounded-full ${otpExpiry > 10 ? "bg-green-500" : "bg-amber-500"} animate-pulse`} />
                    <span className="text-muted-foreground">
                      Истекает через <span className="font-mono font-bold text-foreground">{otpExpiry}с</span>
                    </span>
                  </div>
                  <Button
                    view="flat"
                    onClick={() => {
                      navigator.clipboard.writeText(otpCode);
                      toast.success("OTP скопирован");
                    }}
                    size="s"
                  >
                    Копировать
                  </Button>
                </>
              ) : (
                <div className="flex flex-col items-center gap-4 py-4">
                  <div className="text-muted-foreground text-sm">
                    Нет активного OTP
                  </div>
                  <Button
                    onClick={handleGenerateOtp}
                    disabled={otpLoading || !userId}
                    loading={otpLoading}
                  >
                    Сгенерировать OTP
                  </Button>
                </div>
              )}
              {otpCode && (
                <Button
                  view="outlined"
                  onClick={handleGenerateOtp}
                  disabled={otpLoading}
                  loading={otpLoading}
                  size="s"
                >
                  Обновить
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Select
              value={userId}
              onChange={(next) => {
                setUserId(next);
                setQrToken("");
              }}
              options={userOptions}
              placeholder={usersLoading ? text("common", "loading") : text("integrations", "user_qr")}
              label={text("integrations", "user_qr")}
              disabled={usersLoading || userOptions.length === 0}
            />
            <Select
              value={integrationId}
              onChange={setIntegrationId}
              options={integrationOptions}
              placeholder={text("integrations", "integration_label")}
              label={text("integrations", "integration_label")}
            />
            <Select
              value={selectedKeyId}
              onChange={(next) => {
                setSelectedKeyId(next);
                const found = integrationKeys.find((item) => (item.id ?? item.Id) === next);
                const keyValue = found?.key ?? found?.Key ?? "";
                if (keyValue) {
                  setApiKey(String(keyValue));
                }
              }}
              options={keyOptions}
              placeholder={keysLoading ? text("common", "loading") : text("integrations", "key_label")}
              label={text("integrations", "key_label")}
              disabled={!integrationId || keysLoading || keyOptions.length === 0}
            />
            <Input
              value={apiKey}
              onUpdate={setApiKey}
              placeholder={text("integrations", "api_key_label")}
              label={text("integrations", "api_key_label")}
              size="l"
              clearable
            />
            <Input
              value={qrToken}
              onUpdate={setQrToken}
              placeholder={text("integrations", "qr_token_label") || "QR Token"}
              label={text("integrations", "qr_token_label")}
              size="l"
              clearable
            />
            <Input
              value={scanContext}
              onUpdate={setScanContext}
              placeholder="mp | partner | access"
              label={text("integrations", "scan_context") + " (opt)"}
              size="l"
              clearable
            />
            <Input
              value={contextId}
              onUpdate={setContextId}
              placeholder="context id"
              label={text("integrations", "context_id") + " (opt)"}
              size="l"
              clearable
            />
            <Input
              value={deviceId}
              onUpdate={setDeviceId}
              placeholder="device id"
              label={text("integrations", "device_id") + " (opt)"}
              size="l"
              clearable
            />
            <Input
              value={deviceType}
              onUpdate={setDeviceType}
              placeholder="mp | access"
              label={text("integrations", "device_type") + " (opt)"}
              size="l"
              clearable
            />
            <Input
              value={signatureTimestamp}
              onUpdate={setSignatureTimestamp}
              placeholder="unix timestamp"
              label={text("integrations", "timestamp") + " (opt)"}
              size="l"
              clearable
            />
            <Input
              value={signature}
              onUpdate={setSignature}
              placeholder="HMAC signature"
              label={text("integrations", "signature") + " (opt)"}
              size="l"
              clearable
            />
            <Input
              value={traceId}
              onUpdate={setTraceId}
              placeholder="trace id"
              label={text("integrations", "trace_id") + " (opt)"}
              size="l"
              clearable
            />
          </div>

          {response?.meta?.degraded && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[12px] text-amber-200">
              degraded: {response?.meta?.reason || "users_timeout"}
            </div>
          )}

          <div className="rounded-2xl border border-border/40 bg-surface p-4">
            <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {text("integrations", "scan_response")}
            </div>
            <pre className="mt-3 whitespace-pre-wrap text-xs text-foreground/90">
              {response ? JSON.stringify(response, null, 2) : text("common", "no_data")}
            </pre>
          </div>
        </div>
      </PageShell>
    </AccessGate>
  );
}
