import { detectIdentifierType } from "./validation";
import { API_ORIGIN, resolveApiOrigin } from "@/lib/api/origin";

export type AuthMethod = 'password' | 'otp';

export interface IdentifyResponse {
    exists: boolean;
    authMethod: AuthMethod;
    isBlocked: boolean;
    error?: string;
}

export interface TokenResponse {
    success: boolean;
    accessToken: string;
    refreshToken: string;
    retryAfterSeconds: number;
    userId?: string;
    error?: string;
}

export interface CookieLoginResponse {
    success: boolean;
    action?: string;
    tempToken?: string;
    recoveryEmailMask?: string;
    otpauthUri?: string;
    debugCode?: string;
    retryAfterSeconds?: number;
    userId?: string;
    error?: string;
}

export interface OtpRequestResponse {
    sent: boolean;
    retryAfterSeconds: number;
    debugCode?: string;
    userExists: boolean;
    selectedChannel?: string;
    error?: string;
}

/**
 * Identifies a user and returns the preferred authentication method
 */
export async function identifyUser(identifier: string): Promise<IdentifyResponse> {
    try {
        const inferredAuthMethod: AuthMethod = detectIdentifierType(identifier) === "phone" ? "otp" : "password";

        const response = await fetch(`${API_ORIGIN}/api/auth/identify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ identifier }),
            credentials: "include",
            cache: "no-store",
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));

            let errorMessage: string | undefined = errorData.error;
            if (!errorMessage) {
                if (response.status === 404) errorMessage = "user_not_found";
                else if (response.status === 429) errorMessage = "too_many_requests";
                else if (response.status >= 500) errorMessage = "service_unavailable";
                else errorMessage = "request_failed";
            }

            return {
                exists: false,
                authMethod: inferredAuthMethod,
                isBlocked: false,
                error: errorMessage
            };
        }

        const data = await response.json();
        if (typeof data?.exists !== "boolean" || typeof data?.isBlocked !== "boolean") {
            return { exists: false, authMethod: inferredAuthMethod, isBlocked: false, error: "invalid_response" };
        }
        const authMethod: AuthMethod =
            data?.authMethod === "otp" || data?.authMethod === "password" ? data.authMethod : inferredAuthMethod;

        return { ...data, authMethod } as IdentifyResponse;
    } catch (error) {
        console.error("Identify error:", error);
        const inferredAuthMethod: AuthMethod = detectIdentifierType(identifier) === "phone" ? "otp" : "password";
        return { exists: false, authMethod: inferredAuthMethod, isBlocked: false, error: "Connection failed" };
    }
}

/**
 * Performs password login
 */
export async function loginWithPassword(
    identifier: string,
    password: string,
    deviceId: string = 'web-browser',
    pow?: { challengeId: string; nonce: string }
): Promise<TokenResponse> {
    const response = await fetch(`${API_ORIGIN}/api/auth/login/password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            login: identifier,
            password,
            deviceId,
            challengeId: pow?.challengeId,
            nonce: pow?.nonce
        }),
        credentials: "include",
        cache: "no-store",
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Login failed");
    }

    return await response.json();
}

/**
 * Requests an OTP for phone-based authentication
 */
export async function requestOtp(payload: {
    phone: string;
    deviceId: string;
    channel: 'sms' | 'call' | 'telegram';
    pow?: { challengeId: string; nonce: string };
}): Promise<OtpRequestResponse> {
    const { pow, ...body } = payload;

    const response = await fetch(`${API_ORIGIN}/api/auth/otp/request`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(pow?.challengeId && pow?.nonce
                ? { "X-Pow-Challenge-Id": pow.challengeId, "X-Pow-Nonce": pow.nonce }
                : {})
        },
        body: JSON.stringify(body),
        credentials: "include",
        cache: "no-store",
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to request OTP");
    }

    return await response.json();
}

/**
 * Verifies OTP and issues tokens
 */
export async function verifyOtp(payload: {
    phone: string;
    code: string;
    deviceId: string;
    devicePublicKey?: string;
}): Promise<TokenResponse> {
    const response = await fetch(`${API_ORIGIN}/api/auth/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
        cache: "no-store",
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "OTP verification failed");
    }

    return await response.json();
}

export async function requestOtpSafe(payload: {
    phone: string;
    deviceId: string;
    channel: 'sms' | 'call' | 'telegram';
    pow?: { challengeId: string; nonce: string };
}): Promise<OtpRequestResponse> {
    try {
        return await requestOtp(payload);
    } catch (err) {
        const message = err instanceof Error ? err.message : "request_failed";
        return { sent: false, retryAfterSeconds: 0, userExists: false, error: message };
    }
}

export async function loginWithPasswordCookie(
    identifier: string,
    password: string,
    deviceId: string,
    pow?: { challengeId: string; nonce: string }
): Promise<CookieLoginResponse> {
    const response = await fetch(`${API_ORIGIN}/api/auth/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Auth-Mode": "cookie",
            // Treat "wizard next step" responses as normal 200 responses to avoid DevTools noise.
            "X-Auth-Action-Response": "200",
        },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({
            login: identifier,
            password,
            deviceId,
            challengeId: pow?.challengeId,
            nonce: pow?.nonce,
        }),
    });

    const data = (await response.json().catch(() => ({}))) as any;

    if (data?.action && data?.tempToken) {
        return {
            success: false,
            action: String(data.action),
            tempToken: String(data.tempToken),
            recoveryEmailMask: typeof data.recoveryEmailMask === "string" ? data.recoveryEmailMask : undefined,
            userId: typeof data.userId === "string" ? data.userId : undefined,
        };
    }

    if (!response.ok) {
        return { success: false, error: data?.error || "login_failed" };
    }

    return {
        success: Boolean(data?.success),
        retryAfterSeconds: typeof data?.retryAfterSeconds === "number" ? data.retryAfterSeconds : undefined,
        userId: typeof data?.userId === "string" ? data.userId : undefined,
        error: typeof data?.error === "string" ? data.error : undefined,
    };
}

async function systemPost(path: string, body: unknown): Promise<CookieLoginResponse> {
    const origin = resolveApiOrigin();
    const url = origin ? `${origin}${path}` : path;
    let response: Response;
    try {
        response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Auth-Mode": "cookie",
                // Treat "wizard next step" responses as normal 200 responses to avoid DevTools noise.
                "X-Auth-Action-Response": "200",
            },
            credentials: "include",
            cache: "no-store",
            body: JSON.stringify(body),
        });
    } catch (error) {
        // Fallback to same-origin when cross-origin is blocked (CORS / network).
        if (url !== path) {
            try {
                response = await fetch(path, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Auth-Mode": "cookie",
                        "X-Auth-Action-Response": "200",
                    },
                    credentials: "include",
                    cache: "no-store",
                    body: JSON.stringify(body),
                });
            } catch (fallbackError) {
                console.error("System auth request failed", fallbackError);
                return { success: false, error: "network_error" };
            }
        } else {
            console.error("System auth request failed", error);
            return { success: false, error: "network_error" };
        }
    }

    const data = (await response.json().catch(() => ({}))) as any;

    if (data?.action && data?.tempToken) {
        return {
            success: false,
            action: String(data.action),
            tempToken: String(data.tempToken),
            recoveryEmailMask: typeof data.recoveryEmailMask === "string" ? data.recoveryEmailMask : undefined,
            otpauthUri: typeof data.otpauthUri === "string" ? data.otpauthUri : undefined,
            debugCode: typeof data.debugCode === "string" ? data.debugCode : undefined,
            userId: typeof data.userId === "string" ? data.userId : undefined,
            error: typeof data.error === "string" ? data.error : undefined,
        };
    }

    if (!response.ok) {
        return { success: false, error: data?.error || "request_failed" };
    }

    return {
        success: Boolean(data?.success ?? true),
        tempToken: typeof data?.tempToken === "string" ? data.tempToken : undefined,
        recoveryEmailMask: typeof data?.recoveryEmailMask === "string" ? data.recoveryEmailMask : undefined,
        otpauthUri: typeof data?.otpauthUri === "string" ? data.otpauthUri : undefined,
        debugCode: typeof data?.debugCode === "string" ? data.debugCode : undefined,
        userId: typeof data?.userId === "string" ? data.userId : undefined,
        error: typeof data?.error === "string" ? data.error : undefined,
    };
}

export async function systemChangePassword(tempToken: string, newPassword: string): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/change-password", { tempToken, newPassword });
}

export async function systemUpdateProfile(
    tempToken: string,
    payload: { login?: string; recoveryEmail?: string },
): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/profile", { tempToken, ...payload });
}

export async function systemSetRecoveryEmail(tempToken: string, email: string, code?: string): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/email", { tempToken, email, code: code ?? "" });
}

export async function systemSetup2fa(tempToken: string): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/2fa/setup", { tempToken });
}

export async function systemVerify2fa(tempToken: string, code: string): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/2fa/verify", { tempToken, code });
}

export async function systemVerifyTotp(tempToken: string, code: string): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/totp/verify", { tempToken, code });
}

export async function systemRecoveryInit(tempToken: string): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/recovery/init", { tempToken });
}

export async function systemRecoveryVerify(tempToken: string, code: string): Promise<CookieLoginResponse> {
    return await systemPost("/api/auth/system/recovery/verify", { tempToken, code });
}

export async function verifyOtpCookie(payload: {
    phone: string;
    code: string;
    deviceId: string;
    devicePublicKey?: string;
}): Promise<CookieLoginResponse> {
    const response = await fetch(`${API_ORIGIN}/api/auth/otp/verify`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Auth-Mode": "cookie",
            // Treat "wizard next step" responses as normal 200 responses to avoid DevTools noise.
            "X-Auth-Action-Response": "200",
        },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as Partial<CookieLoginResponse>;
    if ((data as any)?.action && (data as any)?.tempToken) {
        return {
            success: false,
            action: String((data as any).action),
            tempToken: String((data as any).tempToken),
            recoveryEmailMask: typeof (data as any).recoveryEmailMask === "string" ? (data as any).recoveryEmailMask : undefined,
            userId: typeof (data as any).userId === "string" ? (data as any).userId : undefined,
        };
    }
    if (!response.ok) {
        return { success: false, error: (data as any)?.error || "otp_verify_failed" };
    }
    return {
        success: Boolean(data.success),
        retryAfterSeconds: typeof data.retryAfterSeconds === "number" ? data.retryAfterSeconds : undefined,
        userId: typeof data.userId === "string" ? data.userId : undefined,
        error: typeof data.error === "string" ? data.error : undefined,
    };
}

/**
 * Debounce function for optimizing API calls
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
    func: T,
    wait: number
): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout | null = null;

    return (...args: Parameters<T>) => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
}
