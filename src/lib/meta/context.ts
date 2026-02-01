export interface MetaContextPolicy {
  allowAdvanced: boolean;
  allowedTypes?: string[];
  allowedPresets?: string[];
}

export const MetaContextPolicies = {
  integrationPartnerFields: {
    allowAdvanced: true,
    allowedTypes: [
      "text",
      "number",
      "boolean",
      "datetime",
      "select",
      "reference",
      "file",
      "json",
      "system",
    ],
  } satisfies MetaContextPolicy,
  integrationPartnerMetadata: {
    allowAdvanced: true,
  } satisfies MetaContextPolicy,
};
