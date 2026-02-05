"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { Gear, Magnifier, Plus, PlugConnection } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { PageFilters } from "@/components/rplus-ui/PageFilters";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { useIntegrations } from "./hooks/useIntegrations";
import { useIntegrationsFilters } from "./hooks/useIntegrationsFilters";
import { useTranslation } from "@/components/providers/i18n-provider";
import { buildIntegrationRegistryRows, getIntegrationRegistryColumns } from "./models/integration.registry";
import { buildIntegrationFilters } from "./models/integration.filters";

export default function AdminIntegrationsPage() {
  const router = useRouter();
  const { integrations, setIntegrationActive, removeIntegration, isLoading } = useIntegrations();
  const { text } = useTranslation();
  const {
    query, setQuery,
    category, setCategory,
    status, setStatus,
    accessLevel, setAccessLevel,
    hasKey, setHasKey,
    onlySync, setOnlySync,
    filtered
  } = useIntegrationsFilters(integrations);

  const filters = buildIntegrationFilters({
    category, setCategory,
    status, setStatus,
    accessLevel, setAccessLevel,
    hasKey, setHasKey,
    onlySync, setOnlySync,
    text
  });

  const rows = useMemo(
    () =>
      buildIntegrationRegistryRows(filtered, {
        onOpen: (item) => router.push(`/admin/integrations/${item.id}`),
        onToggleActive: async (item, next) => {
          const result = await setIntegrationActive(item.id, next);
          if (!result.ok) {
            toast.error(result.error ?? text("common", "error_update"));
          }
        },
        onDelete: async (item) => {
          const confirmed = window.confirm(text("integrations", "delete_confirm_desc"));
          if (!confirmed) return;
          const result = await removeIntegration(item.id);
          if (!result.ok) {
            toast.error(result.error ?? text("common", "error_delete"));
            return;
          }
          toast.success(text("integrations", "delete_success"));
        },
        text,
      }),
    [filtered, removeIntegration, router, setIntegrationActive, text],
  );

  const columns = useMemo(() => getIntegrationRegistryColumns(text), [text]);

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageShell
        title={text("integrations", "title")}
        variant="transparent"
        search={
          <Input
            value={query}
            onUpdate={setQuery}
            placeholder={text("integrations", "search_placeholder")}
            leadingIcon={Magnifier}
            size="l"
            clearable
            className="w-full"
          />
        }
        toolbar={<PageFilters className="flex-wrap justify-end" filters={filters} />}
        actions={
          <div className="flex items-center gap-2">
            <ActionMenu
              align="end"
              side="bottom"
              trigger={
                <Button
                  view="flat"
                  size="l"
                  className="h-[40px] w-[40px] p-0 flex items-center justify-center text-muted-foreground hover:text-foreground"
                  title={text("common", "settings")}
                >
                  <Icon data={Gear} size={18} />
                </Button>
              }
              items={[
                [
                  {
                    label: text("integrations", "menu_scan"),
                    icon: PlugConnection,
                    onClick: () => router.push("/admin/integrations/scan"),
                  }
                ],
                [
                  {
                    label: text("integrations", "menu_sync"),
                    icon: PlugConnection,
                    onClick: () => router.push("/admin/integrations/sync"),
                  }
                ]
              ]}
            />

            <Button onClick={() => router.push("/admin/integrations/create")}>
              <Icon data={Plus} size={16} />
              {text("integrations", "create_new")}
            </Button>
          </div>
        }
      >
        <div className="flex-1 min-h-0">
          <RegistryTable
            columns={columns}
            rows={rows}
            isLoading={isLoading}
            className="h-full border-0 rounded-none sm:border sm:rounded-lg"
            emptyState={
              <EmptyState
                title={text("integrations", "not_found_title")}
                description={text("integrations", "not_found_desc")}
                icon={PlugConnection}
              />
            }
          />
        </div>

      </PageShell>
    </AccessGate >
  );
}
