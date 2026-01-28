export const PERMISSION_TRANSLATIONS: Record<string, string> = {
    // Users
    "users.view": "Просмотр списка пользователей",
    "users.create": "Создание новых пользователей",
    "users.edit": "Редактирование карточек пользователей",
    "users.delete": "Удаление пользователей",
    "users.manage": "Полное управление пользователями",

    // Roles
    "roles.view": "Просмотр каталога ролей",
    "roles.manage": "Управление ролями (создание/удаление)",
    "roles.assign": "Назначение и отзыв ролей",

    // HR
    "hr.profile.view": "Просмотр HR-деталей (Личное дело)",
    "hr.profile.edit": "Редактирование HR-данных",
    "hr.salary.view": "Доступ к информации о зарплате",
    "hr.manage": "Управление кадровыми процессами",

    // Access (General)
    "access.view": "Просмотр настроек доступа",
    "access.manage": "Управление политиками доступа",

    // Access Apps (Integration)
    "access.apps.create": "Создание прав интеграции",
    "access.apps.read": "Чтение прав интеграции",
    "access.apps.update": "Изменение прав интеграции",
    "access.apps.delete": "Удаление прав интеграции",

    // Generic Domains
    "reports.view": "Просмотр аналитических отчетов",
    "settings.view": "Просмотр системных настроек",
    "settings.edit": "Изменение системных настроек",
    "audit.view": "Просмотр журнала аудита",
    "tasks.view": "Просмотр реестра задач",
    "tasks.manage": "Управление задачами",
    "dict.view": "Просмотр справочников",
    "dict.manage": "Редактирование справочников",
};

export const DOMAIN_TRANSLATIONS: Record<string, string> = {
    users: "Пользователи",
    roles: "Ролевая модель",
    hr: "Кадры и Сотрудники",
    access: "Управление доступом",
    reports: "Отчетность",
    settings: "Настройки",
    tasks: "Задачи",
    audit: "Аудит",
    dict: "Справочники",
    org: "Орг. структура",
    other: "Прочее",
};

export function getPermissionText(id: string, fallbackTitle?: string): string {
    if (PERMISSION_TRANSLATIONS[id]) return PERMISSION_TRANSLATIONS[id];
    if (fallbackTitle) return fallbackTitle;
    return id; // Fallback to ID if no translation
}

export function getDomainText(domain: string): string {
    return DOMAIN_TRANSLATIONS[domain] || domain.toUpperCase();
}
