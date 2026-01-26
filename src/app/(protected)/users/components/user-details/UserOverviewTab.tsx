"use client";

import React from "react";
import type { UserListItem } from "../UsersTable/types";
import { usePermission } from "@/hooks/usePermission";
import { useAuthStore } from "@/lib/auth/store";
import { UserOverviewCard } from "./UserOverviewCard";
import { UserEditForm } from "./UserEditForm";

export function UserOverviewTab({
  user,
  isTargetRoot = false,
}: {
  open: boolean; // kept for compatibility if needed elsewhere, but effectively unused now
  user: UserListItem | null;
  isTargetRoot?: boolean;
}) {
  const { check } = usePermission();
  const viewerUserId = useAuthStore((s) => s.userId);
  const viewerPermissions = useAuthStore((s) => s.permissions);
  const isRoot = viewerPermissions.includes("*");
  const canManageUsers = isRoot || check("users.manage");
  const isViewingSelf = !!user && !!viewerUserId && user.userId === viewerUserId;

  if (!user) return null;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <UserOverviewCard
        user={user}
        isTargetRoot={isTargetRoot}
      />

      <UserEditForm
        user={user}
        canManageUsers={canManageUsers}
        isViewingSelf={isViewingSelf}
      />
    </div>
  );
}
