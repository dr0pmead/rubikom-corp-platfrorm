"use client";

import type { ReactNode } from "react";
import { useAuthStore } from "@/lib/auth/store";

interface AccessGateProps {
  p: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export const AccessGate = ({ p, children, fallback = null }: AccessGateProps) => {
  const permissions = useAuthStore((state) => state.permissions);

  // Logic:
  // 1. If admin ("*") -> allow all
  // 2. Otherwise check specific permission
  const isRoot = permissions.includes("*");
  const hasAccess = isRoot || permissions.includes(p);

  if (hasAccess) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
};
