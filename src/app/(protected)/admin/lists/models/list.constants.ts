import type { ListItem, ListSource } from "./list.types";

export const LIST_CATEGORIES = [
  { id: "core", label: "Системные" },
  { id: "hr", label: "HR" },
  { id: "crm", label: "CRM" },
  { id: "integrations", label: "Интеграции" },
];

export const LISTS: ListItem[] = [
  {
    id: "org-units",
    title: "Подразделения",
    description: "Оргструктура и служебные группы.",
    category: "core",
    source: "system",
    entity: "Организация",
    itemsCount: 84,
    updatedAt: "2 часа назад",
  },
  {
    id: "positions",
    title: "Должности",
    description: "Матрица должностей для назначений.",
    category: "core",
    source: "system",
    entity: "Сотрудники",
    itemsCount: 42,
    updatedAt: "вчера",
  },
  {
    id: "work-format",
    title: "Форматы занятости",
    description: "Офис, гибрид, удаленно.",
    category: "hr",
    source: "manual",
    entity: "HR-профиль",
    itemsCount: 6,
    updatedAt: "сегодня",
  },
  {
    id: "benefits",
    title: "Пакеты льгот",
    description: "Наборы для сегментов и бонусов.",
    category: "hr",
    source: "manual",
    entity: "HR-профиль",
    itemsCount: 12,
    updatedAt: "3 дня назад",
  },
  {
    id: "kpi-templates",
    title: "Шаблоны KPI",
    description: "Наборы показателей для ролей.",
    category: "crm",
    source: "manual",
    entity: "CRM",
    itemsCount: 18,
    updatedAt: "5 дней назад",
  },
  {
    id: "doc-types",
    title: "Типы документов",
    description: "Категории файлов для личных дел.",
    category: "hr",
    source: "system",
    entity: "Документы",
    itemsCount: 14,
    updatedAt: "1 час назад",
  },
  {
    id: "integration-1c",
    title: "Справочник 1С",
    description: "Синхронизация номенклатуры из 1С.",
    category: "integrations",
    source: "sync",
    entity: "Интеграции",
    itemsCount: 1520,
    updatedAt: "15 минут назад",
    syncStatus: "ok",
  },
  {
    id: "vendors",
    title: "Контрагенты",
    description: "Список поставщиков для CRM.",
    category: "crm",
    source: "sync",
    entity: "CRM",
    itemsCount: 236,
    updatedAt: "40 минут назад",
    syncStatus: "syncing",
  },
];

export const SOURCE_LABELS: Record<ListSource, string> = {
  system: "Системный",
  manual: "Ручной",
  sync: "Синхронизация",
};

export const SYNC_LABELS: Record<string, string> = {
  ok: "Синхронизировано",
  syncing: "Идет синхронизация",
  error: "Ошибка синхронизации",
};
