"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { PageFilters } from "@/components/rplus-ui/PageFilters";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { EntityCreateDialog } from "@/components/rplus-ui/EntityCreateDialog";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Magnifier, Plus, Gear, LayoutList } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { useGraphRules } from "./hooks/useGraphRules";
import { useLoyaltyFilters } from "./hooks/useLoyaltyFilters";
import { buildGraphRuleRows, LOYALTY_RULE_COLUMNS } from "./models/rule.registry";
import { buildCreateLoyaltyRuleSchema } from "./models/rule.form";
import { buildLoyaltyFilters } from "./models/rule.filters";
import type { CreateGraphRuleRequest } from "@/lib/loyalty/graph";
import { buildLoyaltyEventOptions, getLoyaltyRegistry } from "@/lib/loyalty/registry";

type TriggerType = "event" | "schedule";

const buildDefaultGraph = () => {
  const triggerId = crypto.randomUUID();
  const endId = crypto.randomUUID();
  return {
    start: triggerId,
    nodes: [
      { id: triggerId, type: "trigger" },
      { id: endId, type: "end" },
    ],
    edges: [{ from: triggerId, to: endId }],
  };
};

const attachTriggerConfig = (
  graph: { start: string; nodes: Array<Record<string, unknown>>; edges: Array<Record<string, unknown>> },
  triggerType: TriggerType,
  eventType: string,
  schedule: {
    period: string;
    time: string;
    dayOfWeek?: string | null;
    dayOfMonth?: string | null;
  } | null
) => {
  const nodes = graph.nodes.map((node) =>
    node.id === graph.start
      ? {
        ...node,
        triggerType,
        eventType,
        schedule,
      }
      : node
  );

  return { ...graph, nodes };
};

export default function LoyaltyRulesPage() {
  const router = useRouter();
  const { rules, createRule, setRuleStatus } = useGraphRules();

  // Filters Hook
  const {
    query, setQuery,
    status, setStatus,
    triggerType, setTriggerType,
    filtered
  } = useLoyaltyFilters(rules);

  const [createOpen, setCreateOpen] = useState(false);
  const [eventOptions, setEventOptions] = useState<{ value: string; label: string }[]>([
    { value: "system.cron.v1", label: "system.cron.v1" },
  ]);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      const registry = await getLoyaltyRegistry(controller.signal);
      const options = buildLoyaltyEventOptions(registry);
      if (options.length > 0) setEventOptions(options);
    })();
    return () => controller.abort();
  }, []);

  // Registry Rows
  const rows = useMemo(
    () =>
      buildGraphRuleRows(filtered, {
        onOpen: (rule) => router.push(`/admin/loyalty/${rule.id}`),
        onToggleActive: async (rule, next) => {
          const ok = await setRuleStatus(rule.id, next);
          if (!ok) return;
          toast.success(next ? "Правило активировано" : "Правило остановлено");
        },
      }),
    [filtered, router, setRuleStatus]
  );

  // Filter Models
  const filters = buildLoyaltyFilters({
    status, setStatus,
    triggerType, setTriggerType
  });

  const createSchema = useMemo(
    () => buildCreateLoyaltyRuleSchema(eventOptions, eventOptions[0]?.value),
    [eventOptions]
  );

  return (
    <AccessGate capability={[Permissions.LOYALTY_GRAPH_RULES_READ, Permissions.LOYALTY_GRAPH_RULES_CREATE]}>
      <PageShell
        title="Лояльность"
        variant="transparent"
        search={
          <Input
            value={query}
            onUpdate={setQuery}
            placeholder="Поиск правил..."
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
                    label: "Реестр событий",
                    icon: LayoutList,
                    onClick: () => { }, // Placeholder for future use
                    disabled: true
                  }
                ]
              ]}
            />
            <Button onClick={() => setCreateOpen(true)}>
              <Icon data={Plus} size={16} />
              Создать правило
            </Button>
          </div>
        }
      >
        <div className="flex-1 min-h-0">
          <RegistryTable
            columns={LOYALTY_RULE_COLUMNS}
            rows={rows}
            className="h-full border-0 rounded-none sm:border sm:rounded-lg"
            emptyState={
              <EmptyState
                title="Нет правил"
                description="Создайте ваше первое правило лояльности."
              />
            }
          />
        </div>

        <EntityCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          title="Создать правило"
          description="Настройте триггер и создайте базовый граф."
          submitLabel="Создать"
          schema={createSchema}
          onSubmit={async (values) => {
            const triggerType = String(values.triggerType ?? "event") as TriggerType;
            const eventType = String(values.eventType ?? "").trim();
            const schedulePeriod = String(values.schedulePeriod ?? "daily").trim();
            const scheduleTime = String(values.scheduleTime ?? "00:00").trim();
            const scheduleDayOfWeek = String(values.scheduleDayOfWeek ?? "").trim();
            const scheduleDayOfMonth = String(values.scheduleDayOfMonth ?? "").trim();
            const maxExecutionsRaw = String(values.maxExecutions ?? "").trim();
            const maxExecutionsValue = maxExecutionsRaw === "" ? null : Number(maxExecutionsRaw);
            const maxExecutions =
              maxExecutionsValue && maxExecutionsValue > 0 ? Math.floor(maxExecutionsValue) : null;

            const resolvedTopic = triggerType === "schedule" ? "system.cron.v1" : eventType;

            const baseGraph = buildDefaultGraph();
            const graph = attachTriggerConfig(
              baseGraph,
              triggerType,
              resolvedTopic,
              triggerType === "schedule"
                ? {
                  period: schedulePeriod,
                  time: scheduleTime,
                  dayOfWeek: scheduleDayOfWeek || null,
                  dayOfMonth: scheduleDayOfMonth || null,
                }
                : null
            );

            const payload: CreateGraphRuleRequest = {
              name: String(values.name ?? "").trim(),
              topic: resolvedTopic,
              description: String(values.description ?? "").trim() || null,
              priority: Number(values.priority ?? 100) || 100,
              isActive: Boolean(values.isActive),
              maxExecutions,
              graph,
            };

            if (!payload.name || !payload.topic) {
              toast.error("Укажите имя и событие");
              return false;
            }

            const created = await createRule(payload);
            if (!created) return false;
            toast.success("Правило создано");
            router.push(`/admin/loyalty/${created.id}`);
            return true;
          }}
        />
      </PageShell>
    </AccessGate>
  );
}
