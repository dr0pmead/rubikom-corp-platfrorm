"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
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

interface UserOption {
  id: string;
  label: string;
}

export default function IntegrationScanTestPage() {
  const { integrations } = useIntegrations();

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
      return { ok: false, reason: "???????? ?????????? ??? ????? /scan." };
    }
    if (!selectedIntegration.isDiscountPartner) {
      return { ok: false, reason: "/scan ???????? ?????? ??? ??????????? ??????????." };
    }
    if (!selectedIntegration.profileFields || selectedIntegration.profileFields.length === 0) {
      return { ok: false, reason: "???????? ???? ?????? (profile_fields), ????? ???????? /scan." };
    }
    return { ok: true, reason: "" };
  }, [selectedIntegration]);

  const keyOptions = useMemo(() => {
    return integrationKeys.map((item) => {
      const prefix = item.prefix ?? item.Prefix ?? "";
      const status = item.status ?? item.Status ?? "";
      const label = prefix ? `${prefix} ${status ? `· ${status}` : ""}`.trim() : item.id ?? item.Id;
      return {
        value: item.id ?? item.Id ?? "",
        label: label || "Ключ",
      };
    });
  }, [integrationKeys]);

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
        const items = res.items ?? [];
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

  useEffect(() => {
    if (!integrationId) return;
    if (qrToken) return;
    if (!userId) return;
    void handleIssueToken();
  }, [integrationId, qrToken, userId]);

  const handleIssueToken = async () => {
    if (!userId) {
      toast.error("Выберите пользователя для генерации QR-токена");
      return;
    }
    try {
      const res = await issueQrToken(userId);
      setQrToken(res.token ?? "");
      toast.success("QR-токен создан");
    } catch (e: any) {
      toast.error(e?.message ?? "Не удалось получить QR-токен");
    }
  };

  const handleScan = async () => {
    if (!scanReadiness.ok) {
      toast.error(scanReadiness.reason);
      return;
    }
    if (!apiKey.trim()) {
      toast.error("Укажите API-ключ интеграции");
      return;
    }
    if (!qrToken.trim()) {
      toast.error("Укажите QR-токен");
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
        toast.error("Скан не прошел");
        return;
      }

      setResponse(result.data);
      toast.success("Скан выполнен");
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка сканирования");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageShell
        title="Проверка сканов"
        description="Тестовый вызов /scan для интеграций. Используйте API-ключ и QR-токен."
        actions={
          <div className="flex items-center gap-2">
            <Button view="flat" onClick={handleIssueToken}>
              Сгенерировать QR-токен
            </Button>
            <Button onClick={handleScan} disabled={isLoading || !scanReadiness.ok}>
              {isLoading ? "Сканирование..." : "Сканировать"}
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Select
              value={userId}
              onChange={(next) => {
                setUserId(next);
                setQrToken("");
              }}
              options={userOptions}
              placeholder={usersLoading ? "Загрузка пользователей..." : "Пользователь"}
              label="Пользователь (для QR)"
              disabled={usersLoading || userOptions.length === 0}
            />
            <Select
              value={integrationId}
              onChange={setIntegrationId}
              options={integrationOptions}
              placeholder="Интеграция"
              label="Интеграция (для удобства)"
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
              placeholder={keysLoading ? "Загрузка ключей..." : "Ключ интеграции"}
              label="Ключи (если доступны)"
              disabled={!integrationId || keysLoading || keyOptions.length === 0}
            />
            <Input
              value={apiKey}
              onUpdate={setApiKey}
              placeholder="API-ключ интеграции"
              label="API-ключ"
              size="l"
              clearable
            />
            <Input
              value={qrToken}
              onUpdate={setQrToken}
              placeholder="QR-токен"
              label="QR-токен"
              size="l"
              clearable
            />
            <Input
              value={scanContext}
              onUpdate={setScanContext}
              placeholder="mp | partner | access"
              label="x-scan-context (опционально)"
              size="l"
              clearable
            />
            <Input
              value={contextId}
              onUpdate={setContextId}
              placeholder="context id"
              label="x-context-id (опционально)"
              size="l"
              clearable
            />
            <Input
              value={deviceId}
              onUpdate={setDeviceId}
              placeholder="device id"
              label="x-device-id (опционально)"
              size="l"
              clearable
            />
            <Input
              value={deviceType}
              onUpdate={setDeviceType}
              placeholder="mp | access"
              label="x-device-type (опционально)"
              size="l"
              clearable
            />
            <Input
              value={signatureTimestamp}
              onUpdate={setSignatureTimestamp}
              placeholder="unix timestamp"
              label="X-Scan-Timestamp (опционально)"
              size="l"
              clearable
            />
            <Input
              value={signature}
              onUpdate={setSignature}
              placeholder="HMAC signature"
              label="X-Scan-Signature (опционально)"
              size="l"
              clearable
            />
            <Input
              value={traceId}
              onUpdate={setTraceId}
              placeholder="trace id"
              label="x-trace-id (опционально)"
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
              Ответ /scan
            </div>
            <pre className="mt-3 whitespace-pre-wrap text-xs text-foreground/90">
              {response ? JSON.stringify(response, null, 2) : "Нет ответа"}
            </pre>
          </div>
        </div>
      </PageShell>
    </AccessGate>
  );
}
