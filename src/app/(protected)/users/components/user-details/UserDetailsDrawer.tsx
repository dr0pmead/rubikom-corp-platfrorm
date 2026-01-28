"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button, Icon } from "@gravity-ui/uikit";
import { Xmark } from "@gravity-ui/icons";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserOverviewTab } from "./UserOverviewTab";
import { UserAccessTab } from "./UserAccessTab";
import { UserHrTab } from "./UserHrTab";
import { useUserDetailsStore, type UserDetailsTab } from "./store";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";

export function UserDetailsDrawer() {
  const { isOpen, selectedUser, activeTab, closeUser, setTab } = useUserDetailsStore();
  const [isTargetRoot, setIsTargetRoot] = useState(false);

  const title = useMemo(() => {
    if (!selectedUser) return "";
    const name = [selectedUser.lastName, selectedUser.firstName, selectedUser.middleName].filter(Boolean).join(" ");
    return name || selectedUser.userId;
  }, [selectedUser]);

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && closeUser()}>
      <AnimatePresence>
        {isOpen ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild>
              <motion.div
                initial={{ x: "100%", opacity: 0.5 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "100%", opacity: 0.5 }}
                transition={{ type: "spring", stiffness: 350, damping: 40 }}
                className={cn(
                  "fixed right-3 top-3 bottom-3 z-50 w-full max-w-[920px] bg-background border border-border shadow-2xl rounded-2xl",
                  "flex flex-col overflow-hidden outline-none",
                )}
              >
                <DialogPrimitive.Title className="sr-only">Профиль пользователя</DialogPrimitive.Title>
                {/* Header */}
                <div className="flex-none px-6 py-5 border-b border-border/40 bg-background/80 backdrop-blur-md flex items-center justify-between sticky top-0 z-10">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Профиль сотрудника</div>
                    <div className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                      {title || "Загрузка..."}
                      {selectedUser?.isActive && <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm" />}
                    </div>
                  </div>
                  <Button
                    view="flat"
                    size="l"
                    onClick={closeUser}
                    className="rounded-full w-9 h-9 p-0 flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <Icon data={Xmark} size={20} />
                  </Button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar relative bg-background">
                  <Tabs value={activeTab} onValueChange={(v) => setTab(v as UserDetailsTab)} className="min-h-full flex flex-col">

                    {/* Navigation */}
                    <div className="flex-none px-6 pt-6 pb-2">
                      <TabsList className="w-fit justify-start h-auto p-1 bg-muted/30 rounded-lg gap-1 border border-border/40">
                        <TabsTrigger value="overview" className="rounded-md px-4 py-2 text-[13px] font-medium transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm text-muted-foreground hover:text-foreground/80">Общее</TabsTrigger>

                        <AccessGate capability={Permissions.ACCESS_VIEW}>
                          <TabsTrigger value="access" className="rounded-md px-4 py-2 text-[13px] font-medium transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm text-muted-foreground hover:text-foreground/80">Доступ</TabsTrigger>
                        </AccessGate>

                        <AccessGate capability={Permissions.HR_PROFILE_VIEW}>
                          <TabsTrigger value="hr" className="rounded-md px-4 py-2 text-[13px] font-medium transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm text-muted-foreground hover:text-foreground/80">HR данные</TabsTrigger>
                        </AccessGate>
                      </TabsList>
                    </div>

                    <div className="flex-1 px-6 pb-6 pt-4">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activeTab}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.2 }}
                          className="h-full"
                        >
                          <TabsContent value="overview" className="m-0 focus-visible:outline-none h-full space-y-6" forceMount={activeTab === 'overview' ? true : undefined}>
                            <UserOverviewTab open={isOpen} user={selectedUser} isTargetRoot={isTargetRoot} />
                          </TabsContent>

                          <TabsContent value="access" className="m-0 focus-visible:outline-none h-full space-y-6" forceMount={activeTab === 'access' ? true : undefined}>
                            <UserAccessTab
                              open={isOpen}
                              active={activeTab === "access"}
                              user={selectedUser}
                              onRootDetected={setIsTargetRoot}
                            />
                          </TabsContent>

                          <TabsContent value="hr" className="m-0 focus-visible:outline-none h-full space-y-6" forceMount={activeTab === 'hr' ? true : undefined}>
                            <UserHrTab open={isOpen} active={activeTab === "hr"} user={selectedUser} />
                          </TabsContent>
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </Tabs>
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null
        }
      </AnimatePresence >
    </DialogPrimitive.Root >
  );
}
