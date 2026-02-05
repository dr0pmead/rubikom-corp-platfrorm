import type { PageFilterItem } from "@/components/rplus-ui/PageFilters";

interface LoyaltyFiltersParams {
    status: string;
    setStatus: (value: string) => void;
    triggerType: string;
    setTriggerType: (value: string) => void;
    text: (keyset: string, key: string) => string;
}

export function buildLoyaltyFilters({
    status,
    setStatus,
    triggerType,
    setTriggerType,
    text,
}: LoyaltyFiltersParams): PageFilterItem[] {
    return [
        {
            id: "status",
            label: text("loyalty", "filter_status"),
            value: status,
            onChange: setStatus,
            width: 140,
            options: [
                { value: "all", label: text("loyalty", "filter_status_all") },
                { value: "active", label: text("loyalty", "filter_status_active") },
                { value: "paused", label: text("loyalty", "filter_status_paused") },
            ],
        },
        {
            id: "triggerType",
            label: text("loyalty", "filter_trigger"),
            value: triggerType,
            onChange: setTriggerType,
            width: 160,
            options: [
                { value: "all", label: text("loyalty", "filter_trigger_all") },
                { value: "event", label: text("loyalty", "filter_trigger_event") },
                { value: "schedule", label: text("loyalty", "filter_trigger_schedule") },
            ],
        },
    ];
}
