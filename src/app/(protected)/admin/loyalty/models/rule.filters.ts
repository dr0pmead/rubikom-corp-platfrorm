import type { PageFilterItem } from "@/components/rplus-ui/PageFilters";

interface LoyaltyFiltersParams {
    status: string;
    setStatus: (value: string) => void;
    triggerType: string;
    setTriggerType: (value: string) => void;
}

export function buildLoyaltyFilters({
    status,
    setStatus,
    triggerType,
    setTriggerType,
}: LoyaltyFiltersParams): PageFilterItem[] {
    return [
        {
            id: "status",
            label: "Статус",
            value: status,
            onChange: setStatus,
            width: 140,
            options: [
                { value: "all", label: "Любой" },
                { value: "active", label: "Активно" },
                { value: "paused", label: "Пауза" },
            ],
        },
        {
            id: "triggerType",
            label: "Тип триггера",
            value: triggerType,
            onChange: setTriggerType,
            width: 160,
            options: [
                { value: "all", label: "Все типы" },
                { value: "event", label: "Событие" },
                { value: "schedule", label: "Расписание" },
            ],
        },
    ];
}
