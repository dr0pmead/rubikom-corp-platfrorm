import { useIntegrationsContext } from "../context/IntegrationsContext";

// Re-export types if needed by consumers, though ideally they import from types file
export type { CreateIntegrationPayload, CreateIntegrationResult } from "../context/IntegrationsContext";

export function useIntegrations() {
  return useIntegrationsContext();
}
