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
} as const;

export type Permission = typeof Permissions[keyof typeof Permissions];
