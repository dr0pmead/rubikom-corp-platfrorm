"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, Icon, Text, TextInput } from "@gravity-ui/uikit";
import { ArrowRotateRight, Magnifier } from "@gravity-ui/icons";
import { AccessGate } from "@/components/auth/AccessGate";
import { clearAuth, setMe, useAuthStore } from "@/lib/auth/store";
import { fetchMe } from "@/lib/auth/me";
import { apiJson } from "@/lib/api/http";
import { Permissions, type Permission } from "@/lib/access/permissions";

type PermissionCatalogItem = {
  id: string;
  appId: string;
  resource: string;
  action: string;
  title: string;
  description?: string;
  status: string;
  supportedContexts: string[];
  sourceService?: string;
};

export default function DebugPermissionsPage() {
  const loaded = useAuthStore((s) => s.loaded);
  const userId = useAuthStore((s) => s.userId);
  const tenantId = useAuthStore((s) => s.tenantId);
  const permissions = useAuthStore((s) => s.permissions);

  const [isReloading, setIsReloading] = useState(false);
  const [error, setError] = useState<string>("");

  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string>("");
  const [catalog, setCatalog] = useState<PermissionCatalogItem[]>([]);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [showCatalogDetails, setShowCatalogDetails] = useState(false);
  const catalogAbortRef = useRef<AbortController | null>(null);

  const sortedPermissions = useMemo(
    () => [...permissions].sort((a, b) => a.localeCompare(b)),
    [permissions],
  );

  const isRoot = useMemo(() => sortedPermissions.includes("*"), [sortedPermissions]);

  const filteredCatalog = useMemo(() => {
    const term = catalogQuery.trim().toLowerCase();
    if (!term) return catalog;

    return catalog.filter((p) => {
      const hay = `${p.id} ${p.title} ${p.resource}.${p.action} ${p.sourceService ?? ""}`.toLowerCase();
      return hay.includes(term);
    });
  }, [catalog, catalogQuery]);

  async function loadCatalog() {
    catalogAbortRef.current?.abort();
    const ac = new AbortController();
    catalogAbortRef.current = ac;

    setCatalogLoading(true);
    setCatalogError("");

    try {
      const res = await apiJson<unknown>(
        "/api/access/permissions?includeDeprecated=true",
        { method: "GET", signal: ac.signal },
        true,
      );

      const items = Array.isArray(res)
        ? (res as PermissionCatalogItem[])
        : Array.isArray((res as any)?.items)
          ? ((res as any).items as PermissionCatalogItem[])
          : [];

      setCatalog(items.filter((x) => typeof x?.id === "string").sort((a, b) => a.id.localeCompare(b.id)));
    } catch (e) {
      if ((e as any)?.name === "AbortError") return;
      setCatalogError(e instanceof Error ? e.message : "Failed to load permission catalog");
    } finally {
      setCatalogLoading(false);
    }
  }

  async function reload() {
    setIsReloading(true);
    setError("");
    try {
      const me = await fetchMe();
      if (!me.id) {
        clearAuth();
        setError("No user id returned from /api/users/me");
        return;
      }
      setMe({ userId: me.id, tenantId: me.tenantId, permissions: me.permissions });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reload /api/users/me");
    } finally {
      setIsReloading(false);
    }
  }

  useEffect(() => {
    void loadCatalog();
    return () => catalogAbortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Text variant="header-2">Permission Debugger</Text>
        <Button view="action" loading={isReloading} onClick={reload}>
          Reload /users/me
        </Button>
      </div>

      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Text variant="subheader-3">Session</Text>
          <Text>loaded: {String(loaded)}</Text>
          <Text>userId: {userId || "-"}</Text>
          <Text>tenantId: {tenantId || "-"}</Text>
          {isRoot ? <Text color="positive">ROOT: *</Text> : null}

          {error ? <Text color="danger">{error}</Text> : null}

          <Text variant="subheader-3">Permissions ({sortedPermissions.length})</Text>
          <pre style={{ background: "#0b0d10", color: "#e6e8eb", padding: 12, overflowX: "auto", margin: 0 }}>
            {JSON.stringify(sortedPermissions, null, 2)}
          </pre>
        </div>
      </Card>

      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Text variant="subheader-3">All available permissions ({filteredCatalog.length})</Text>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Button view="flat" size="m" selected={showCatalogDetails} onClick={() => setShowCatalogDetails((v) => !v)}>
              {showCatalogDetails ? "Hide details" : "Show details"}
            </Button>
            <Button view="flat" size="m" loading={catalogLoading} onClick={loadCatalog}>
              <Icon data={ArrowRotateRight} size={16} className="mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12 }}>
          <TextInput
            placeholder="Search by id/title/resource/action..."
            hasClear
            value={catalogQuery}
            onUpdate={setCatalogQuery}
            startContent={<Icon data={Magnifier} size={16} className="text-foreground/50 ml-1" />}
            className="w-full"
          />
        </div>

        {catalogError ? (
          <div style={{ marginTop: 10 }}>
            <Text color="danger">{catalogError}</Text>
          </div>
        ) : null}

        <pre style={{ background: "#0b0d10", color: "#e6e8eb", padding: 12, overflowX: "auto", marginTop: 12 }}>
          {JSON.stringify(
            showCatalogDetails
              ? filteredCatalog.map((p) => ({
                id: p.id,
                title: p.title,
                status: p.status,
                sourceService: p.sourceService ?? null,
              }))
              : filteredCatalog.map((p) => p.id),
            null,
            2,
          )}
        </pre>
      </Card>

      <Card style={{ padding: 16 }}>
        <Text variant="subheader-3">AccessGate tests</Text>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
          <AccessGate
            capability={[Permissions.HR_PROFILE_VIEW]}
            fallback={
              <Button view="flat-danger" disabled>
                No Access (fallback)
              </Button>
            }
          >
            <Button view="action">Has 'hr.view'</Button>
          </AccessGate>

          <AccessGate capability={["super.mega.admin.delete_internet" as Permission]}>
            <Button view="outlined-danger">YOU SHOULD NOT SEE THIS</Button>
          </AccessGate>
        </div>
      </Card>
    </div>
  );
}
