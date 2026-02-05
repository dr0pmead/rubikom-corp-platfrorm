"use client";

import React, { useMemo } from "react";
import { UserHrTab } from "./UserHrTab";
import { UserLoyaltyTab } from "./UserLoyaltyTab";
import { UserWalletTab } from "./UserWalletTab";
import { useUserDetailsStore } from "./store";
import { RightDrawer } from "@/components/fields/RightDrawer";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export function UserDetailsDrawer() {
  const { isOpen, selectedUser, activeTab, closeUser, setTab } = useUserDetailsStore();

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
      <Tabs value={activeTab} onValueChange={(v) => setTab(v as typeof activeTab)} className="h-full flex flex-col">
        <div className="px-6 pt-4">
          <TabsList className="w-full justify-start h-auto p-1 bg-muted/30 rounded-lg gap-1">
            <TabsTrigger
              value="hr"
              className="px-4 py-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
            >
              HR
            </TabsTrigger>
            <TabsTrigger
              value="loyalty"
              className="px-4 py-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
            >
              Лояльность
            </TabsTrigger>
            <TabsTrigger
              value="wallet"
              className="px-4 py-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
            >
              Кошелёк
            </TabsTrigger>
          </TabsList>
        </div>
        <div className="flex-1 min-h-0">
          <TabsContent value="hr" className="mt-0 h-full">
            <UserHrTab open={isOpen} active={activeTab === "hr"} user={selectedUser} />
          </TabsContent>
          <TabsContent value="loyalty" className="mt-0 h-full">
            <UserLoyaltyTab open={isOpen} active={activeTab === "loyalty"} user={selectedUser} />
          </TabsContent>
          <TabsContent value="wallet" className="mt-0 h-full">
            <UserWalletTab open={isOpen} active={activeTab === "wallet"} user={selectedUser} />
          </TabsContent>
        </div>
      </Tabs>
    </RightDrawer>
  );
}
