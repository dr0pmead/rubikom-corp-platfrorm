"use client";

import { useEffect, useState } from "react";
import { fetchMe } from "@/lib/auth/me";
import { clearAuth, markLoaded, setMe, useAuthStore } from "@/lib/auth/store";
import { ApiError } from "@/lib/api/http";
import { ROUTES } from "@/lib/routes";

export function AuthBootstrap() {
  const loaded = useAuthStore((s) => s.loaded);
  const userId = useAuthStore((s) => s.userId);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    // We consider the bootstrap "done" only when we have a user id.
    // It's possible to end up with `loaded=true` but `userId=''` after a transient network failure.
    // In that case we must retry, otherwise the UI will silently stop calling protected APIs.
    if (loaded && userId) return;

    const controller = new AbortController();
    let retryTimer: number | null = null;

    (async () => {
      try {
        const me = await fetchMe(controller.signal);
        if (!me.id) {
          clearAuth();
          window.location.href = ROUTES.login;
          return;
        }
        setMe({ userId: me.id, tenantId: me.tenantId, permissions: me.permissions });
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          clearAuth();
          window.location.href = ROUTES.login;
          return;
        }

        markLoaded();

        // Retry after a short backoff. This avoids a "stuck" state where client-side APIs never run.
        if (!controller.signal.aborted) {
          retryTimer = window.setTimeout(() => setRetryTick((x) => x + 1), 1500);
        }
      }
    })();

    return () => {
      if (retryTimer) window.clearTimeout(retryTimer);
      controller.abort();
    };
  }, [loaded, userId, retryTick]);

  return null;
}
