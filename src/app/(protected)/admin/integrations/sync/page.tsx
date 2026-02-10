"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { getIntegrationKeys, runIntegrationListSync } from "@/lib/integration/api";
import { listMetaLists } from "@/lib/meta/api";
import { useIntegrations } from "../hooks/useIntegrations";
import { useTranslation } from "@/components/providers/i18n-provider";

interface MetaListOption {
  id: string;
  key: string;
  title: string;
}

export default function IntegrationListSyncTestPage() {
  const { integrations } = useIntegrations();
  const { text } = useTranslation();

  // ... (State variables)
  const [integrationId, setIntegrationId] = useState<string>("");
  const [integrationKeys, setIntegrationKeys] = useState<any[]>([]);
  const [selectedKeyId, setSelectedKeyId] = useState<string>("");
  const [keysLoading, setKeysLoading] = useState(false);
  const [apiKey, setApiKey] = useState("");

  const [lists, setLists] = useState<MetaListOption[]>([]);
  const [listsLoading, setListsLoading] = useState(false);
  const [listId, setListId] = useState<string>("");

  const [mode, setMode] = useState<"upsert" | "delete">("upsert");
  const [dryRun, setDryRun] = useState(true);
  const [externalId, setExternalId] = useState("A-1");
  const [payloadJson, setPayloadJson] = useState('{"name":"Gold","discount":10}');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);

  // ... (useMemo for options)
  const integrationOptions = useMemo(
    () =>
      integrations.map((item) => ({
        value: item.id,
        label: item.title,
      })),
    [integrations],
  );

  const listOptions = useMemo(
    () =>
      lists.map((item) => ({
        value: item.id,
        label: item.title ? `${item.title} (${item.key})` : item.key,
      })),
    [lists],
  );

  const keyOptions = useMemo(() => {
    return integrationKeys.map((item) => {
      const prefix = item.prefix ?? item.Prefix ?? "";
      const status = item.status ?? item.Status ?? "";
      const label = prefix ? `${prefix} ${status ? `• ${status}` : ""}`.trim() : item.id ?? item.Id;
      return {
        value: item.id ?? item.Id ?? "",
        label: label || text("integrations", "key_label"),
      };
    });
  }, [integrationKeys, text]);

  // ... (useEffect hooks same as before)
  useEffect(() => {
    let active = true;
    setListsLoading(true);
    listMetaLists()
      .then((items) => {
        if (!active) return;
        const mapped = items.map((item) => ({
          id: String(item.id),
          key: String(item.key),
          title: String(item.title ?? item.key),
        }));
        setLists(mapped);
        if (!listId && mapped.length) {
          setListId(mapped[0].id);
        }
      })
      .catch(() => {
        if (!active) return;
        setLists([]);
      })
      .finally(() => {
        if (!active) return;
        setListsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [listId]);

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
      // ignore
    }
  }, [integrationId, apiKey]);

  useEffect(() => {
    if (!integrationId) return;
    if (apiKey) return;
    try {
      const cached = localStorage.getItem(`rplus.integrationKey.${integrationId}`);
      if (cached) setApiKey(cached);
    } catch {
      // ignore
    }
  }, [integrationId, apiKey]);

  const handleRun = async () => {
    if (!listId) {
      toast.error(text("integrations", "error_list_required"));
      return;
    }
    if (!apiKey.trim()) {
      toast.error(text("integrations", "error_api_key"));
      return;
    }
    if (!externalId.trim()) {
      toast.error(text("integrations", "error_external_id_required"));
      return;
    }

    let payload: any = undefined;
    if (mode === "upsert") {
      try {
        payload = JSON.parse(payloadJson);
      } catch {
        toast.error(text("integrations", "error_payload_invalid"));
        return;
      }
    }

    setIsLoading(true);
    setResponse(null);
    try {
      const result = await runIntegrationListSync({
        listId,
        apiKey: apiKey.trim(),
        mode,
        dryRun,
        items: [{ externalId: externalId.trim(), payload }],
      });

      if (!result.ok) {
        setResponse(result.error ?? { error: "sync_failed" });
        toast.error(text("integrations", "sync_failed"));
        return;
      }

      setResponse(result.data);
      toast.success(text("integrations", "sync_success"));
    } catch (e: any) {
      toast.error(e?.message ?? text("integrations", "sync_error"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageShell
        title={text("integrations", "sync_title")}
        description={text("integrations", "sync_desc")}
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={handleRun} disabled={isLoading}>
              {isLoading ? text("integrations", "running") : text("integrations", "run_sync")}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6 p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
            <Select
              value={listId}
              onChange={setListId}
              options={listOptions}
              placeholder={listsLoading ? text("common", "loading") : text("integrations", "list_label")}
              label={text("integrations", "list_label")}
              disabled={listsLoading || listOptions.length === 0}
            />
            <Select
              value={mode}
              onChange={(next) => setMode(next as "upsert" | "delete")}
              options={[
                { value: "upsert", label: "upsert" },
                { value: "delete", label: "delete" },
              ]}
              label={text("integrations", "mode_label")}
            />
            <Select
              value={dryRun ? "true" : "false"}
              onChange={(next) => setDryRun(next === "true")}
              options={[
                { value: "true", label: "dryRun = true" },
                { value: "false", label: "dryRun = false" },
              ]}
              label={text("integrations", "dry_run_label")}
            />
            <Input
              value={externalId}
              onUpdate={setExternalId}
              placeholder="A-1"
              label={text("integrations", "external_id")}
              size="l"
              clearable
            />
          </div>

          {mode === "upsert" && (
            <TextArea
              value={payloadJson}
              onUpdate={setPayloadJson}
              minRows={6}
              maxRows={12}
              label={text("integrations", "payload_label")}
              placeholder='{"name":"Gold","discount":10}'
              className="w-full"
            />
          )}

          <div className="rounded-2xl border border-border/40 bg-surface p-4">
            <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {text("integrations", "response_label")}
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
