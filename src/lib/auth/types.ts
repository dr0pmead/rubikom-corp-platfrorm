export interface User {
    id: string;
    login: string;
    roles: string[];
    // Add other user fields as needed
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface Session {
    user: User | null;
    authenticated: boolean;
    accessToken?: string; // Optional, usually we just check authenticated status on client
}

export interface SessionPayload {
    sub: string; // User ID
    role?: string | string[];
    version?: number; // Session version for forced logout
    exp: number; // Expiration timestamp
    // Add other JWT claims
}
