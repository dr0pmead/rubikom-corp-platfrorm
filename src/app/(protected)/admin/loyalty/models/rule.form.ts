import type { EntityFormSchema, EntityFormValues } from "@/components/rplus-ui/EntityForm";

interface EventOption {
  value: string;
  label: string;
}

const isSchedule = (values: EntityFormValues) => values.triggerType === "schedule";
const isWeekly = (values: EntityFormValues) => values.schedulePeriod === "weekly";
const isMonthly = (values: EntityFormValues) => values.schedulePeriod === "monthly";

export const buildCreateLoyaltyRuleSchema = (
  eventOptions: EventOption[],
  defaultEvent?: string
): EntityFormSchema => ({
  fields: [
    {
      id: "name",
      type: "text",
      label: "Название правила",
      placeholder: "Пример: Бонус за регистрацию",
      required: true,
      span: "full",
    },
    {
      id: "triggerType",
      type: "select",
      label: "Тип триггера",
      options: [
        { value: "event", label: "Событие" },
        { value: "schedule", label: "Расписание" },
      ],
      defaultValue: "event",
    },
    {
      id: "eventType",
      type: "select",
      label: "Событие",
      options: eventOptions,
      required: true,
      defaultValue: defaultEvent,
      visibleWhen: (values) => values.triggerType !== "schedule",
    },
    {
      id: "schedulePeriod",
      type: "select",
      label: "Периодичность",
      options: [
        { value: "daily", label: "Ежедневно" },
        { value: "weekly", label: "Еженедельно" },
        { value: "monthly", label: "Ежемесячно" },
      ],
      defaultValue: "daily",
      visibleWhen: isSchedule,
    },
    {
      id: "scheduleTime",
      type: "text",
      label: "Время (HH:mm)",
      placeholder: "00:00",
      defaultValue: "00:00",
      visibleWhen: isSchedule,
    },
    {
      id: "scheduleDayOfWeek",
      type: "text",
      label: "День недели (1-7)",
      placeholder: "1 = Понедельник",
      visibleWhen: (values) => isSchedule(values) && isWeekly(values),
    },
    {
      id: "scheduleDayOfMonth",
      type: "text",
      label: "День месяца (1-28)",
      placeholder: "1",
      visibleWhen: (values) => isSchedule(values) && isMonthly(values),
    },
    {
      id: "priority",
      type: "text",
      label: "Приоритет",
      placeholder: "100",
      defaultValue: "100",
    },
    {
      id: "maxExecutions",
      type: "text",
      label: "Макс. выполнений",
      placeholder: "Без ограничений",
    },
    {
      id: "description",
      type: "textarea",
      label: "Описание",
      placeholder: "Краткое описание правила",
      span: "full",
    },
    {
      id: "isActive",
      type: "toggle",
      label: "Активно",
      description: "Правило будет выполняться при совпадении условий.",
      defaultValue: true,
    },
  ],
});
