/**
 * Proof-of-Work (PoW) Bot Verification API Client
 */

import { getApiOriginFallback } from "@/lib/api/origin";

export interface ChallengeResponse {
    challengeId: string;
    salt: string;
    difficulty: number;
    expiresAt: number;
    scope: string;
}

export interface VerifyResponse {
    isValid: boolean;
    error?: string;
    hash?: string;
}

const API_ORIGIN = getApiOriginFallback();
if (!API_ORIGIN) console.warn("RPlus API Origin is not defined in environment variables (NEXT_PUBLIC_API_URL).");
const POW_BASE_STORAGE_KEY = "rplus_pow_base_path";

function tryGetCachedPowBase(): string | null {
    if (typeof window === "undefined") return null;
    try {
        const value = localStorage.getItem(POW_BASE_STORAGE_KEY);
        return value && value.startsWith("/") ? value : null;
    } catch {
        return null;
    }
}

function tryCachePowBase(value: string): void {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(POW_BASE_STORAGE_KEY, value);
    } catch {
        // ignore
    }
}

async function postJsonWithFallback<TResponse>(
    paths: string[],
    body: unknown,
    onSuccessPath?: (path: string) => void,
): Promise<TResponse> {
    let lastError: unknown;

    for (const path of paths) {
        try {
            const response = await fetch(`${API_ORIGIN}${path}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: "include",
                cache: "no-store",
                body: JSON.stringify(body),
            });

            if (response.ok) {
                onSuccessPath?.(path);
                const contentType = response.headers.get("content-type") ?? "";
                if (!contentType.toLowerCase().includes("application/json")) {
                    const text = await response.text().catch(() => "");
                    throw new Error(`Expected JSON but got ${contentType || "unknown"} from ${path}: ${text.slice(0, 100)}`);
                }
                return await response.json();
            }

            if (response.status === 404) {
                lastError = new Error(`Not found: ${path}`);
                continue;
            }

            const errorText = await response.text().catch(() => "");
            lastError = new Error(`Request failed (${response.status}) for ${path}: ${errorText.slice(0, 100)}`);
            break;
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError instanceof Error ? lastError : new Error('Request failed');
}

/**
 * Fetches a new PoW challenge from the server
 */
export async function fetchChallenge(scope: string = 'auth'): Promise<ChallengeResponse> {
    const cachedBase = tryGetCachedPowBase();
    const bases = [cachedBase, '/api/pow', '/api/guard/pow', '/pow']
        .filter((x): x is string => Boolean(x))
        .filter((value, index, arr) => arr.indexOf(value) === index);
    const paths = bases.map(b => `${b}/challenge`);

    return await postJsonWithFallback<ChallengeResponse>(
        paths,
        { scope },
        (path) => {
            if (path.endsWith('/challenge')) tryCachePowBase(path.slice(0, -'/challenge'.length));
        },
    );
}

/**
 * Submits the solved challenge nonce for verification
 */
export async function verifyChallenge(challengeId: string, nonce: string): Promise<VerifyResponse> {
    const cachedBase = tryGetCachedPowBase();
    const bases = [cachedBase, '/api/pow', '/api/guard/pow', '/pow']
        .filter((x): x is string => Boolean(x))
        .filter((value, index, arr) => arr.indexOf(value) === index);
    const paths = bases.map(b => `${b}/verify`);

    return await postJsonWithFallback<VerifyResponse>(
        paths,
        { challengeId, nonce },
        (path) => {
            if (path.endsWith('/verify')) tryCachePowBase(path.slice(0, -'/verify'.length));
        },
    );
}

/**
 * Solves the PoW challenge by finding a nonce that produces a hash with the required difficulty.
 * Difficulty is defined as the number of leading zero characters in the hex string.
 */
export async function solveChallenge(challenge: ChallengeResponse): Promise<string> {
    const { challengeId, salt, difficulty } = challenge;
    const target = '0'.repeat(difficulty);
    let nonce = 0;

    const encoder = new TextEncoder();

    while (true) {
        const nonceStr = nonce.toString();
        const data = encoder.encode(`${challengeId}:${nonceStr}:${salt}`);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        if (hashHex.startsWith(target)) {
            return nonceStr;
        }

        nonce++;

        // Safety break for extremely high difficulties in dev
        if (nonce > 1000000) {
            console.warn("PoW taking too long, aborting...");
            return nonceStr;
        }
    }
}
