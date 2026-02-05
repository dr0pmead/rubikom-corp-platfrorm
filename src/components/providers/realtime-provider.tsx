'use client';

import { useEffect, useRef } from 'react';
import { realtime } from '@/lib/realtime/client';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth/store';
// import { toast } from '@/lib/toast';

export function RealtimeProvider() {
    const router = useRouter();
    const routerRef = useRef(router);
    routerRef.current = router;
    const loaded = useAuthStore((s) => s.loaded);
    const userId = useAuthStore((s) => s.userId);

    useEffect(() => {
        if (!loaded || !userId) return;

        let refreshTimer: ReturnType<typeof setTimeout> | null = null;
        let lastRefreshAt = 0;

        const requestRefresh = () => {
            const now = Date.now();

            // Coalesce bursts of invalidation signals (avoid refresh storms)
            if (now - lastRefreshAt < 1000) return;

            lastRefreshAt = now;

            if (refreshTimer) clearTimeout(refreshTimer);
            refreshTimer = setTimeout(() => {
                refreshTimer = null;
                routerRef.current.refresh();
            }, 150);
        };

        // Initialize Realtime
        realtime.connect();

        // Setup Event Listeners for side effects (Router, Toast)
        const handleInvalidate = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail.target === 'router' || detail.target === 'access') {
                requestRefresh();
            }
        };

        const handleNotify = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            console.log('[Realtime UI Notification]', detail.text);
        };

        window.addEventListener('rplus:invalidate', handleInvalidate);
        window.addEventListener('rplus:notify', handleNotify);

        // Cleanup
        return () => {
            if (refreshTimer) {
                clearTimeout(refreshTimer);
                refreshTimer = null;
            }
            realtime.disconnect();
            window.removeEventListener('rplus:invalidate', handleInvalidate);
            window.removeEventListener('rplus:notify', handleNotify);
        };
    }, [loaded, userId]);

    return null; // Headless provider
}

