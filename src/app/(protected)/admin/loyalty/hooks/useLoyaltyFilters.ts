import { useMemo, useState } from "react";
import type { LoyaltyGraphRuleDto } from "@/lib/loyalty/graph";

export function useLoyaltyFilters(rules: LoyaltyGraphRuleDto[]) {
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("all");
    const [triggerType, setTriggerType] = useState("all");

    const filtered = useMemo(() => {
        return rules.filter((rule) => {
            // Search
            const needle = query.trim().toLowerCase();
            if (needle && ![rule.name, rule.topic, rule.description].some(v => (v ?? "").toLowerCase().includes(needle))) {
                return false;
            }

            // Status
            if (status !== "all") {
                const isActive = status === "active";
                if (rule.isActive !== isActive) return false;
            }

            // Trigger Type (assuming we can deduce it from the graph or topic, typically cron topics imply schedule)
            if (triggerType !== "all") {
                const isSchedule = rule.topic.includes("cron"); // Simple heuristic for now based on page.tsx logic
                if (triggerType === "schedule" && !isSchedule) return false;
                if (triggerType === "event" && isSchedule) return false;
            }

            return true;
        });
    }, [rules, query, status, triggerType]);

    return {
        query,
        setQuery,
        status,
        setStatus,
        triggerType,
        setTriggerType,
        filtered,
    };
}
