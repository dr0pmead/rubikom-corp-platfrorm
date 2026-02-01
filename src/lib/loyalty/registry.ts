import { apiJson } from "@/lib/api/http";

export interface LoyaltyIngressMapping {
  triggerEventType?: string;
  userIdPath?: string;
  occurredAtPath?: string;
  operationIdPath?: string;
  source?: string;
  metadata?: Record<string, string>;
}

export interface LoyaltyRegistry {
  ingressTopics?: string[];
  ingressMappings?: Record<string, LoyaltyIngressMapping>;
}

export async function getLoyaltyRegistry(signal?: AbortSignal): Promise<LoyaltyRegistry | null> {
  try {
    const data = await apiJson<LoyaltyRegistry>("/api/loyalty/registry", {
      method: "GET",
      signal,
    });
    return data ?? null;
  } catch {
    return null;
  }
}

export interface LoyaltyEventOption {
  value: string;
  label: string;
}

export function buildLoyaltyEventOptions(registry: LoyaltyRegistry | null): LoyaltyEventOption[] {
  const events = new Set<string>();

  if (registry?.ingressMappings) {
    Object.values(registry.ingressMappings).forEach((mapping) => {
      if (mapping?.triggerEventType) events.add(mapping.triggerEventType);
    });
  }

  if (events.size === 0 && Array.isArray(registry?.ingressTopics)) {
    registry?.ingressTopics?.forEach((topic) => {
      if (topic) events.add(topic);
    });
  }

  // Always include cron trigger for time-based flows.
  events.add("system.cron.v1");

  return Array.from(events)
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({ value, label: value }));
}
