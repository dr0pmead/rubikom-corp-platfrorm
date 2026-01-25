
const API_Base = process.env.NEXT_PUBLIC_RPLUS_API_URL || 'http://localhost';

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export async function fetchNewTokens(refreshToken: string): Promise<AuthTokens | null> {
    try {
        // In Middleware (Edge), we might need the full URL.
        // We use the same env var logic (prefer internal if checking from node, but this is edge).
        // Middleware runs in a specific env.

        // For simplicity in Docker, we often target the Gateway Public URL or Internal if accessible.
        // If Middleware runs on Vercel/Edge, it must be public URL.
        // If in Docker container (Next.js), it can be internal.
        const apiUrl = process.env.RPLUS_INTERNAL_API_URL || API_Base;

        const res = await fetch(`${apiUrl}/api/auth/refresh`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refreshToken }),
            cache: 'no-store',
        });

        if (!res.ok) return null;

        const data = await res.json();
        if (data.accessToken && data.refreshToken) {
            return {
                accessToken: data.accessToken,
                refreshToken: data.refreshToken
            };
        }
        return null;
    } catch (error) {
        console.error("Token fetch failed:", error);
        return null;
    }
}
