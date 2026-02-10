
// Server-side: prefer internal k8s URL, fallback to public
const API_Base =
    process.env.API_URL ||
    process.env.RPLUS_API_URL ||
    process.env.NEXT_PUBLIC_RPLUS_API_URL ||
    'http://localhost';

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export async function fetchNewTokens(refreshToken: string): Promise<AuthTokens | null> {
    try {
        const apiUrl = API_Base;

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
