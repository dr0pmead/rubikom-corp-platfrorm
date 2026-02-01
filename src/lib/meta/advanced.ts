import { useEffect, useMemo, useState } from "react";
import { fetchMe, updateMyPreferences } from "@/lib/auth/me";
import { Permissions } from "@/lib/access/permissions";

const STORAGE_KEY = "rplus.advancedMode";

export interface AdvancedModeContextPolicy {
  allowAdvanced: boolean;
}

export function useAdvancedModeAccess(policy: AdvancedModeContextPolicy) {
  const [globalFlag, setGlobalFlag] = useState(false);
  const [roleAllowed, setRoleAllowed] = useState(false);
  const [serverBacked, setServerBacked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchMe()
      .then((me) => {
        if (!mounted) return;
        setAuthenticated(Boolean(me.id));
        const permissions = new Set(me.permissions ?? []);
        const hasAdvanced =
          permissions.has("*") ||
          permissions.has(Permissions.META_ADVANCED_READ) ||
          permissions.has(Permissions.META_ADVANCED_WRITE);
        setRoleAllowed(hasAdvanced);

        const serverFlag = me.preferences?.advancedMode;
        if (typeof serverFlag === "boolean") {
          setGlobalFlag(serverFlag);
          setServerBacked(true);
          // If we have server preference, ignore local storage to ensure single source of truth
          if (typeof window !== "undefined") {
            window.localStorage.setItem(STORAGE_KEY, String(serverFlag));
          }
        } else if (typeof window !== "undefined") {
          // Fallback: Use local storage if API didn't return a preference
          const stored = window.localStorage.getItem(STORAGE_KEY);
          setGlobalFlag(stored === "true");
        }
      })
      .catch(() => {
        if (!mounted) return;
        setRoleAllowed(false);
        // Fallback: Offline/Error -> Use local storage
        if (typeof window !== "undefined") {
          const stored = window.localStorage.getItem(STORAGE_KEY);
          setGlobalFlag(stored === "true");
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const advancedAllowed = useMemo(
    () => roleAllowed && policy.allowAdvanced && globalFlag,
    [roleAllowed, policy.allowAdvanced, globalFlag],
  );

  const updateGlobalFlag = (next: boolean) => {
    setGlobalFlag(next);

    if (!authenticated) {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
      }
      return;
    }

    updateMyPreferences({ advancedMode: next })
      .then((result) => {
        setGlobalFlag(result.advancedMode);
        setServerBacked(true);
      })
      .catch(() => {
        if (!serverBacked && typeof window !== "undefined") {
          window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
        }
      });
  };

  return {
    advancedAllowed,
    roleAllowed,
    contextAllowed: policy.allowAdvanced,
    globalFlag,
    setGlobalFlag: updateGlobalFlag,
  };
}
