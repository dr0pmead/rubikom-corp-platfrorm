"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { Select } from "@/components/rplus-ui/Select";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { Gear, Route } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import {
  getGraphRule,
  updateGraphRule,
  updateGraphRuleVariables,
  changeGraphRuleStatus,
  LoyaltyGraphRuleDto,
} from "@/lib/loyalty/graph";
import { buildLoyaltyEventOptions, getLoyaltyRegistry } from "@/lib/loyalty/registry";

type TriggerType = "event" | "schedule";

type TriggerSchedule = {
  period: string;
  time: string;
  dayOfWeek?: string | null;
  dayOfMonth?: string | null;
  utcOffsetMinutes?: number | null;
};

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
  schedule: TriggerSchedule | null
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

const readTriggerConfig = (graph: any, fallbackTopic: string) => {
  const triggerNode = Array.isArray(graph?.nodes)
    ? graph.nodes.find((node: any) => node?.type === "trigger" || node?.type === "start")
    : null;

  const triggerType = triggerNode?.triggerType === "schedule" ? "schedule" : "event";
  const eventType = String(triggerNode?.eventType ?? fallbackTopic ?? "");
  const schedule = triggerNode?.schedule ?? null;

  return { triggerType, eventType, schedule } as {
    triggerType: TriggerType;
    eventType: string;
    schedule: TriggerSchedule | null;
  };
};

export default function LoyaltyRuleEditorPage() {
  const router = useRouter();
  const params = useParams();
  const ruleId = String(params?.id ?? "");

  const [rule, setRule] = useState<LoyaltyGraphRuleDto | null>(null);
  const [name, setName] = useState("");
  const [eventType, setEventType] = useState("");
  const [triggerType, setTriggerType] = useState<TriggerType>("event");
  const [schedulePeriod, setSchedulePeriod] = useState("daily");
  const [scheduleTime, setScheduleTime] = useState("00:00");
  const [scheduleDayOfWeek, setScheduleDayOfWeek] = useState("");
  const [scheduleDayOfMonth, setScheduleDayOfMonth] = useState("");
  const [scheduleOffsetMinutes, setScheduleOffsetMinutes] = useState("300");
  const [priority, setPriority] = useState("100");
  const [maxExecutions, setMaxExecutions] = useState("");
  const [executionsCount, setExecutionsCount] = useState(0);
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [variables, setVariables] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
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

  useEffect(() => {
    if (!ruleId) return;
    const controller = new AbortController();

    (async () => {
      const data = await getGraphRule(ruleId, controller.signal);
      if (!data) {
        toast.error("Правило не найдено");
        router.push("/admin/loyalty");
        return;
      }
      setRule(data);
      setName(data.name ?? "");
      setPriority(String(data.priority ?? 100));
      setMaxExecutions(
        data.maxExecutions === null || data.maxExecutions === undefined ? "" : String(data.maxExecutions)
      );
      setExecutionsCount(data.executionsCount ?? 0);
      setDescription(data.description ?? "");
      setIsActive(Boolean(data.isActive));
      setVariables((data.variables as Record<string, any>) ?? {});

      const graph = data.graph && typeof data.graph === "object" ? (data.graph as any) : buildDefaultGraph();
      const trigger = readTriggerConfig(graph, data.topic ?? "");
      const scheduleFromVars = (data.variables as any)?.schedule ?? null;
      const isCron = String(data.topic ?? "").toLowerCase() === "system.cron.v1";
      const resolvedTriggerType = isCron ? "schedule" : trigger.triggerType;
      setTriggerType(resolvedTriggerType);
      setEventType(trigger.eventType);
      const schedule = scheduleFromVars ?? trigger.schedule;
      if (schedule) {
        setSchedulePeriod(String(schedule.period ?? "daily"));
        setScheduleTime(String(schedule.time ?? "00:00"));
        setScheduleDayOfWeek(String(schedule.dayOfWeek ?? ""));
        setScheduleDayOfMonth(String(schedule.dayOfMonth ?? ""));
        if (schedule.utcOffsetMinutes !== undefined && schedule.utcOffsetMinutes !== null) {
          setScheduleOffsetMinutes(String(schedule.utcOffsetMinutes));
        }
      }
    })();

    return () => controller.abort();
  }, [ruleId, router]);

  const handleSave = useCallback(async () => {
    if (!rule) return;

    const resolvedTopic = triggerType === "schedule" ? "system.cron.v1" : eventType.trim();

    if (!name.trim() || !resolvedTopic) {
      toast.error("Укажите имя и событие");
      return;
    }

    setSaving(true);
    try {
      // Use existing graph from rule state, or default if missing
      const currentGraph = rule.graph && typeof rule.graph === 'object' ? rule.graph : buildDefaultGraph();

      const graph = attachTriggerConfig(
        currentGraph as any,
        triggerType,
        resolvedTopic,
        triggerType === "schedule"
          ? {
            period: schedulePeriod,
            time: scheduleTime,
            dayOfWeek: scheduleDayOfWeek || null,
            dayOfMonth: scheduleDayOfMonth || null,
            utcOffsetMinutes: Number(scheduleOffsetMinutes || 0) || 0
          }
          : null
      );

      const maxExecutionsValue = maxExecutions.trim() === "" ? null : Number(maxExecutions.trim());
      const resolvedMaxExecutions =
        maxExecutionsValue && maxExecutionsValue > 0 ? Math.floor(maxExecutionsValue) : null;

      const scheduleVariables =
        triggerType === "schedule"
          ? {
            schedule: {
              period: schedulePeriod,
              time: scheduleTime,
              dayOfWeek: scheduleDayOfWeek || null,
              dayOfMonth: scheduleDayOfMonth || null,
              utcOffsetMinutes: Number(scheduleOffsetMinutes || 0) || 0
            }
          }
          : {};

      const nextVariables = { ...(variables ?? {}), ...scheduleVariables };

      let ok = true;
      if (rule.isSystem) {
        ok = await updateGraphRuleVariables(rule.id, {
          variables: nextVariables,
        });
        if (ok) {
          await changeGraphRuleStatus(rule.id, { isActive });
        }
      } else {
        ok = await updateGraphRule(rule.id, {
          name: name.trim(),
          topic: resolvedTopic,
          priority: Number(priority || 0) || 0,
          isActive,
          description: description.trim() || null,
          maxExecutions: resolvedMaxExecutions,
          graph,
          variables: nextVariables,
        });
      }

      if (!ok) {
        toast.error("Не удалось сохранить");
        return;
      }
      toast.success("Правило сохранено");
      // Update local state with new graph (trigger config changed)
      setRule(prev => prev ? ({ ...prev, graph, variables: nextVariables }) : prev);
      setVariables(nextVariables);
    } finally {
      setSaving(false);
    }
  }, [
    description,
    eventType,
    isActive,
    name,
    priority,
    rule,
    maxExecutions,
    scheduleDayOfMonth,
    scheduleDayOfWeek,
    schedulePeriod,
    scheduleTime,
    scheduleOffsetMinutes,
    triggerType,
    variables,
  ]);

  const handleToggleActive = useCallback(async () => {
    if (!rule) return;
    const next = !isActive;
    const ok = await changeGraphRuleStatus(rule.id, { isActive: next });
    if (!ok) {
      toast.error("Не удалось обновить статус");
      return;
    }
    setIsActive(next);
    toast.success(next ? "Правило активировано" : "Правило остановлено");
  }, [isActive, rule]);

  const showSchedule = triggerType === "schedule";
  const isSystemRule = Boolean(rule?.isSystem);

  return (
    <AccessGate capability={[Permissions.LOYALTY_GRAPH_RULES_READ, Permissions.LOYALTY_GRAPH_RULES_UPDATE]}>
      <PageShell
        title={rule?.name || "Правило лояльности"}
        description="Настройка метаданных и триггеров."
        onBack={() => router.push("/admin/loyalty")}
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
                    label: "Автоматизация",
                    icon: Route,
                    onClick: () => router.push(`/admin/loyalty/${ruleId}/automation`),
                  }
                ]
              ]}
            />
            <Button variant="outline" onClick={handleToggleActive}>
              {isActive ? "Пауза" : "Запустить"}
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Сохранение..." : "Сохранить"}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col h-full min-h-0">
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Main Settings */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Input
                  label="Название"
                  value={name}
                  onUpdate={setName}
                  size="l"
                  placeholder="Например: Бонус за регистрацию"
                  className="lg:col-span-2"
                />
                <TextArea
                  label="Описание"
                  value={description}
                  onUpdate={setDescription}
                  size="l"
                  rows={3}
                  placeholder="Описание правила"
                  className="lg:col-span-2"
                />
              </div>

              <div className="h-px bg-border/40 my-2" />

              {/* Trigger Settings */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Select
                  label="Тип триггера"
                  value={triggerType}
                  disabled={isSystemRule}
                  onChange={(value) => setTriggerType(value as TriggerType)}
                  options={[
                    { value: "event", label: "Событие" },
                    { value: "schedule", label: "Расписание" },
                  ]}
                />
                <div className="lg:col-span-2">
                  {triggerType === "event" ? (
                    <Select
                      label="Событие"
                      value={eventType}
                      onChange={setEventType}
                      options={eventOptions}
                      disabled={isSystemRule}
                      className="w-full"
                    />
                  ) : (
                    <Input label="Событие" value="system.cron.v1" disabled size="l" className="w-full" />
                  )}
                </div>
              </div>

              {showSchedule && (
                <div className="bg-muted/30 p-4 rounded-lg border border-border/40 grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <Select
                    label="Периодичность"
                    value={schedulePeriod}
                    onChange={setSchedulePeriod}
                    options={[
                      { value: "daily", label: "Ежедневно" },
                      { value: "weekly", label: "Еженедельно" },
                      { value: "monthly", label: "Ежемесячно" },
                    ]}
                  />
                  <Input
                    label="Время (HH:mm)"
                    value={scheduleTime}
                    onUpdate={setScheduleTime}
                    size="l"
                    placeholder="00:00"
                  />
                  <Input
                    label="???????? UTC (???)"
                    value={scheduleOffsetMinutes}
                    onUpdate={setScheduleOffsetMinutes}
                    size="l"
                    placeholder="300"
                  />
                  {schedulePeriod === "weekly" ? (
                    <Input
                      label="День недели (1-7)"
                      value={scheduleDayOfWeek}
                      onUpdate={setScheduleDayOfWeek}
                      size="l"
                      placeholder="1 = Понедельник"
                    />
                  ) : schedulePeriod === "monthly" ? (
                    <Input
                      label="День месяца (1-28)"
                      value={scheduleDayOfMonth}
                      onUpdate={setScheduleDayOfMonth}
                      size="l"
                      placeholder="1"
                    />
                  ) : (
                    <div />
                  )}
                </div>
              )}

              <div className="h-px bg-border/40 my-2" />

              {/* Execution Settings */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Input
                  label="Приоритет"
                  value={priority}
                  onUpdate={setPriority}
                  size="l"
                  placeholder="100"
                />
                <Input
                  label="Макс. исполнений"
                  value={maxExecutions}
                  onUpdate={setMaxExecutions}
                  size="l"
                  placeholder="Неограниченно"
                />
                <Input
                  label="Счетчик исполнений"
                  value={String(executionsCount)}
                  onUpdate={() => { }}
                  size="l"
                  disabled
                />
              </div>

              <div className="flex items-end justify-between border-t border-border/40 pt-6 mt-6">
                <div className="text-sm text-muted-foreground">
                  Статус правила влияет на его выполнение системой.
                </div>
                <SwitchCard
                  label="Активно"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                />
              </div>
            </div>
          </div>
        </div>
      </PageShell>
    </AccessGate>
  );
}
