export const Permissions = {
    // Users
    USERS_VIEW: "users.view",
    USERS_CREATE: "users.create",
    USERS_EDIT: "users.edit",
    USERS_DELETE: "users.delete",
    USERS_MANAGE: "users.manage",

    // Roles
    ROLES_VIEW: "roles.view",
    ROLES_MANAGE: "roles.manage",
    ROLES_ASSIGN: "roles.assign",

    // HR
    HR_PROFILE_VIEW: "hr.profile.view",
    HR_PROFILE_EDIT: "hr.profile.edit",
    HR_SALARY_VIEW: "hr.salary.view",
    HR_FIELDS_READ: "hr.fields.read",
    HR_FIELDS_MANAGE: "hr.fields.manage",

    // Access
    ACCESS_VIEW: "access.view",
    ACCESS_MANAGE: "access.manage",

    // Meta / Lists
    META_LISTS_READ: "meta.lists.read",
    META_LISTS_MANAGE: "meta.lists.manage",
    META_ADVANCED_READ: "meta.advanced.read",
    META_ADVANCED_WRITE: "meta.advanced.write",

    // Integrations
    INTEGRATIONS_READ: "integration.admin.read",
    INTEGRATIONS_MANAGE: "integration.admin.manage",
    INTEGRATIONS_SCAN_FIELDS_MANAGE: "integration.scan_fields.manage",

    // Loyalty Graph Rules
    LOYALTY_GRAPH_RULES_READ: "loyalty.graph_rules.read",
    LOYALTY_GRAPH_RULES_CREATE: "loyalty.graph_rules.create",
    LOYALTY_GRAPH_RULES_UPDATE: "loyalty.graph_rules.update",
    LOYALTY_GRAPH_RULES_DELETE: "loyalty.graph_rules.delete",
} as const;

export type Permission = typeof Permissions[keyof typeof Permissions];
