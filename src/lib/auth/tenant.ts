const EMPTY_TENANT_ID = "00000000-0000-0000-0000-000000000000";
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidTenantId(value?: string | null): value is string {
  if (!value) return false;
  if (value === EMPTY_TENANT_ID) return false;
  return GUID_RE.test(value);
}

