"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Gear, Magnifier, Plus, PlugConnection } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { PageFilters } from "@/components/rplus-ui/PageFilters";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu"; // Added
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { EntityCreateDialog } from "@/components/rplus-ui/EntityCreateDialog";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { useIntegrations } from "./hooks/useIntegrations";
import { useIntegrationsFilters } from "./hooks/useIntegrationsFilters";
import { buildIntegrationRegistryRows, INTEGRATION_REGISTRY_COLUMNS } from "./models/integration.registry";
import { buildIntegrationFilters } from "./models/integration.filters";
import { CREATE_INTEGRATION_FORM_SCHEMA } from "./models/integration.form";
import { IntegrationKeyRevealDialog } from "./components/IntegrationKeyRevealDialog";

export default function AdminIntegrationsPage() {
  const router = useRouter();
  const { integrations, createIntegration, setIntegrationActive, removeIntegration } = useIntegrations();
  const {
    query, setQuery,
    category, setCategory,
    status, setStatus,
    accessLevel, setAccessLevel,
    hasKey, setHasKey,
    onlySync, setOnlySync,
    filtered
  } = useIntegrationsFilters(integrations);

  const [createOpen, setCreateOpen] = useState(false);
  const [createdKey, setCreatedKey] = useState<{
    key: string;
    secret?: string;
    integrationId?: string;
    integrationName?: string;
  } | null>(null);



  const filters = buildIntegrationFilters({
    category, setCategory,
    status, setStatus,
    accessLevel, setAccessLevel,
    hasKey, setHasKey,
    onlySync, setOnlySync
  });
  const rows = useMemo(
    () =>
      buildIntegrationRegistryRows(filtered, {
        onOpen: (item) => router.push(`/admin/integrations/${item.id}`),
        onToggleActive: async (item, next) => {
          const result = await setIntegrationActive(item.id, next);
          if (!result.ok) {
            toast.error(result.error ?? "Не удалось обновить интеграцию");
          }
        },
        onDelete: async (item) => {
          const confirmed = window.confirm(`Удалить интеграцию "${item.title}"?`);
          if (!confirmed) return;
          const result = await removeIntegration(item.id);
          if (!result.ok) {
            toast.error(result.error ?? "Не удалось удалить интеграцию");
            return;
          }
          toast.success("Интеграция удалена");
        },
      }),
    [filtered, removeIntegration, router, setIntegrationActive],
  );

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_READ, Permissions.INTEGRATIONS_MANAGE]}>
      <PageShell
        title="Интеграции"
        variant="transparent"
        search={
          <Input
            value={query}
            onUpdate={setQuery}
            placeholder="Поиск по названию..."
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
                  title="Настройки"
                >
                  <Icon data={Gear} size={18} />
                </Button>
              }
              items={[
                [
                  {
                    label: "Настроить поля",
                    icon: Gear,
                    onClick: () => router.push("/admin/integrations/fields"),
                  }
                ],
                [
                  {
                    label: "Проверка сканов",
                    icon: PlugConnection,
                    onClick: () => router.push("/admin/integrations/scan"),
                  }
                ]
              ]}
            />

            <Button onClick={() => setCreateOpen(true)}>
              <Icon data={Plus} size={16} />
              Создать интеграцию
            </Button>
          </div>
        }
      >
        <div className="flex-1 min-h-0">
          <RegistryTable
            key={JSON.stringify(INTEGRATION_REGISTRY_COLUMNS.map((column) => column.id))}
            className="h-full border-0 rounded-none sm:border sm:rounded-lg" // Full bleed on mobile, bordered on desktop if needed, or just remove borders if inside card
            columns={INTEGRATION_REGISTRY_COLUMNS}
            rows={rows}
            emptyState={
              <EmptyState
                title="Интеграции не найдены"
                description="Скорректируйте фильтры или создайте новое подключение."
                icon={PlugConnection}
              />
            }
          />
        </div>

        <EntityCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          title="Создать интеграцию"
          description="Настройте новое подключение для платформы."
          submitLabel="Создать"
          schema={CREATE_INTEGRATION_FORM_SCHEMA}
          onSubmit={async (values) => {
            const name = String(values.name ?? "").trim();
            if (!name) {
              toast.error("Укажите название интеграции");
              return false;
            }

            const result = await createIntegration({
              name,
              description: String(values.description ?? "").trim() || undefined,
              environment: values.environment === "Test" ? "Test" : "Live",
              isDiscountPartner: Boolean(values.isDiscountPartner),
              accessLevel: values.accessLevel === "system" ? "system" : "limited",
              createKey: true,
            });

            if (!result.ok) {
              toast.error(result.error ?? "Не удалось создать интеграцию");
              return false;
            }

            if (result.key) {
              setCreatedKey({
                key: result.key,
                secret: result.secret,
                integrationId: result.id,
                integrationName: name,
              });
            } else {
              toast.success("Интеграция создана");
            }

            return true;
          }}
        />

        <IntegrationKeyRevealDialog
          open={Boolean(createdKey)}
          apiKey={createdKey?.key ?? ""}
          apiSecret={createdKey?.secret}
          integrationId={createdKey?.integrationId}
          integrationName={createdKey?.integrationName}
          onClose={() => setCreatedKey(null)}
        />

      </PageShell>
    </AccessGate >
  );
}
