export type IntegrationSource = "system" | "manual" | "sync";

export type IntegrationStatus = "ok" | "syncing" | "error" | "paused";
export type IntegrationAccessLevel = "system" | "limited";

export interface IntegrationItem {
  id: string;
  title: string;
  description?: string;
  category: string;
  source: IntegrationSource;
  accessLevel?: IntegrationAccessLevel;
  isDiscountPartner?: boolean;
  discountPartner?: number | null;
  isActive?: boolean;
  profileFields?: string[];
  provider: string;
  entity: string;
  updatedAt: string;
  status?: IntegrationStatus;
  apiKeyCount?: number;
  // New fields for Phase 1
  metadata?: Record<string, any>;
  hasKey?: boolean;
  keyStatus?: "active" | "revoked" | "expired" | "none";
  lastKeyUsedAt?: string | null;
}
