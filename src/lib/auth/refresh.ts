import { cookies } from 'next/headers';

const API_Base = process.env.NEXT_PUBLIC_RPLUS_API_URL || 'http://localhost'; // Ensure this uses internal docker URL if SSR

export async function refreshSession(refreshToken: string, deviceId?: string): Promise<boolean> {
    try {
        // Use internal Docker URL for server-side calls if possible, or public URL
        // Ideally strict separation: process.env.RPLUS_INTERNAL_API_URL
        const apiUrl = process.env.RPLUS_INTERNAL_API_URL || API_Base;

        const res = await fetch(`${apiUrl}/api/auth/refresh`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                refreshToken,
                deviceId: deviceId ?? "",
            }),
            cache: 'no-store',
        });

        if (!res.ok) {
            const store = await cookies();
            store.delete('access_token');
            store.delete('refresh_token');
            store.delete('accessToken');
            store.delete('refreshToken');
            return false;
        }

        const data = await res.json();

        if (!data.accessToken || !data.refreshToken) {
            const store = await cookies();
            store.delete('access_token');
            store.delete('refresh_token');
            store.delete('accessToken');
            store.delete('refreshToken');
            return false;
        }

        const store = await cookies();

        // access_token: Short-lived (e.g., 15 min)
        store.set('access_token', data.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 15, // 15 minutes
            path: '/',
        });
        store.set('accessToken', data.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 15,
            path: '/',
        });

        // refresh_token: Long-lived (e.g., 30 days)
        // Note: Backend might rotate refresh token, so update it.
        store.set('refresh_token', data.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 30, // 30 days
            path: '/',
        });
        store.set('refreshToken', data.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 30,
            path: '/',
        });

        return true;
    } catch (error) {
        console.error("Session refresh failed:", error);
        const store = await cookies();
        store.delete('access_token');
        store.delete('refresh_token');
        store.delete('accessToken');
        store.delete('refreshToken');
        return false;
    }
}
