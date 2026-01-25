import { redirect } from 'next/navigation';
import { getSessionTokens } from './session';
import { refreshSession } from './refresh';
import { ROUTES } from '@/lib/routes';

export interface SessionResult {
    authenticated: boolean;
    accessToken?: string;
}

export async function requireSession(): Promise<SessionResult> {
    const { accessToken, refreshToken } = await getSessionTokens();

    if (accessToken) {
        // Optional: Verify 'sessionVersion' claim here if you have a way to check against DB/Redis
        return { authenticated: true, accessToken };
    }

    if (!accessToken && refreshToken) {
        // Middleware handles refresh now. If we are here, it means Middleware ran, 
        // presumably refreshed (or not), but we still don't see an access token?
        // Actually, if Middleware refreshed, 'accessToken' cookie would be set on the request?
        // No, Middleware sets it on Response. The Request cookies might not be updated in the same pass 
        // unless we did strict chaining, but typically Next.js middleware updates propagate to Layouts 
        // via standard headers if done right.
        // However, standard pattern is: Middleware refreshes -> Redirects (or rewrites) -> Page sees new cookie?
        // Or Middleware modifies request headers.

        // If we want to be safe: We simply fail here. Middleware should have redirected if refresh failed.
        // If refresh succeeded, we *should* see the token.
        return { authenticated: false };
    }

    // Auth failed
    return { authenticated: false };
}

export async function requireAuth() {
    const session = await requireSession();
    if (!session.authenticated) {
        redirect(ROUTES.login);
    }
    return session;
}
