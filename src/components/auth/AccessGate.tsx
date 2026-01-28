import type { ReactNode } from "react";
import { useAuthStore } from "@/lib/auth/store";
import { Permission } from "@/lib/access/permissions";

interface AccessGateProps {
  capability: Permission | Permission[];
  children: ReactNode;
  fallback?: ReactNode;
  waitForLoad?: boolean;
}

export const AccessGate = ({ capability, children, fallback = null, waitForLoad = true }: AccessGateProps) => {
  const { permissions, loaded } = useAuthStore((state) => state);

  if (waitForLoad && !loaded) {
    return null;
  }

  const isRoot = permissions.includes("*");
  const required = Array.isArray(capability) ? capability : [capability];

  // Authorized if root OR has ANY of the required permissions
  const hasAccess = isRoot || required.some(p => permissions.includes(p));

  if (hasAccess) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
};
