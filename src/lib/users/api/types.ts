export interface CreateUserRequest {
    login: string;
    email: string;
    phone: string;
    password: string;
    firstName: string;
    lastName: string;
    middleName?: string;
    roleCode?: string;

    iin?: string;
    birthDate?: string; // YYYY-MM-DD
    hireDate?: string; // YYYY-MM-DD
    organizationNodeId?: string; // root organization
    divisionNodeId?: string;
    departmentNodeId?: string;
    positionNodeId?: string;
    organizationRole?: "EMPLOYEE" | "DEPUTY" | "HEAD";
    hrCustomFields?: Record<string, string>;
}

export interface CreateUserResponse {
    userId: string;
}

export interface UpdateUserRequest {
    login?: string;
    email?: string;
    phone?: string;
    // FIO fields removed - now managed by HR.UpsertProfile
    // firstName, lastName, middleName moved to UpsertHrProfileRequest
}

export interface GatewayAuthUserInfo {
    userId: string;
    login: string;
    email: string;
    phoneHash?: string;
    isBlocked: boolean;
    isActive: boolean;
}

export interface RoleItem {
    id: string;
    code: string;
    name: string;
}

export interface AccessUserRoleAssignment {
    tenantId: string;
    nodeId: string;
    roleCode: string;
    roleName?: string | null;
    pathSnapshot?: string | null;
}

export interface EffectivePermissionsResponse {
    userId: string;
    tenantId: string;
    permissions: string[];
    version: number;
}

export interface WalletSummaryResponse {
    userId: string;
    balance: number;
    history: Array<{
        operationId: string;
        amount: number;
        status: string;
        source?: string;
        createdAt?: string;
        description?: string;
    }>;
}

export interface UserSession {
    sessionId: string;
    ipAddress: string;
    userAgent: string;
    createdAt: string;
    lastActiveAt: string;
}

export interface UserListItem {
    userId: string;
    login: string;
    email: string;
    phone?: string;
    firstName: string;
    lastName: string;
    middleName?: string;
    isActive: boolean;
    isBlocked: boolean;
    createdAt?: string;
    organization?: string;
    division?: string;
    department?: string;
    position?: string;
    status?: string;
    avatarId?: string;
    roles?: string[];
    customFields?: Record<string, any>;
}

export interface UsersListResponse {
    items: UserListItem[];
    totalCount: number;
}
