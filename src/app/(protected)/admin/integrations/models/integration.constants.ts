export const INTEGRATION_CATEGORIES = [
  { id: "partners", label: "Партнеры" },
  { id: "system", label: "Системные" },
  { id: "hr", label: "HR" },
  { id: "crm", label: "CRM" },
  { id: "data", label: "Данные" },
  { id: "finance", label: "Финансы" },
  { id: "security", label: "Безопасность" },
];

export const INTEGRATION_SOURCE_LABELS: Record<string, string> = {
  system: "Системный",
  manual: "Ручной",
  sync: "Синхронизация",
};

export const INTEGRATION_STATUS_LABELS: Record<string, string> = {
  ok: "Синхронизировано",
  syncing: "Идет синхронизация",
  error: "Ошибка синхронизации",
  paused: "Остановлено",
};

export const INTEGRATION_ACCESS_LABELS: Record<string, string> = {
  system: "Системная",
  limited: "Ограниченная",
};
