"use client";

import React, { useMemo } from "react";
import { UserHrTab } from "./UserHrTab";
import { useUserDetailsStore } from "./store";
import { RightDrawer } from "@/components/fields/RightDrawer";

export function UserDetailsDrawer() {
  const { isOpen, selectedUser, activeTab, closeUser } = useUserDetailsStore();

  const title = useMemo(() => {
    if (!selectedUser) return "";
    const name = [selectedUser.lastName, selectedUser.firstName, selectedUser.middleName].filter(Boolean).join(" ");
    return name || selectedUser.userId;
  }, [selectedUser]);

  return (
    <RightDrawer
      open={isOpen}
      title={title || "Загрузка..."}
      subtitle="Личное дело"
      onClose={closeUser}
    >
      <UserHrTab open={isOpen} active={activeTab === "hr"} user={selectedUser} />
    </RightDrawer>
  );
}
