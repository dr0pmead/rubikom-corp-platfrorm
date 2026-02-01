export type ListSource = "system" | "manual" | "sync";

export type SyncStatus = "ok" | "syncing" | "error";

export interface ListItem {
  id: string;
  title: string;
  description?: string;
  category: string;
  source: ListSource;
  entity: string;
  itemsCount: number;
  updatedAt: string;
  syncStatus?: SyncStatus;
}
