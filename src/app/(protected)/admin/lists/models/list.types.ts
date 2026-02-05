export type ListSource = "system" | "manual" | "sync";

export interface ListItem {
  id: string;
  key: string;
  title: string;
  description?: string | null;
  syncMode?: string | null;
  isSystem: boolean;
  isActive: boolean;
  createdAt?: string;
  entityTypeId?: string | null;
  itemsCount: number;
}
