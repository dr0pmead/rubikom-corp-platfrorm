"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button, Icon } from "@gravity-ui/uikit";
import { Xmark } from "@gravity-ui/icons";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { UserListItem } from "../UsersTable/types";
import { UserOverviewTab } from "./UserOverviewTab";
import { UserAccessTab } from "./UserAccessTab";
import { UserHrTab } from "./UserHrTab";

type UserDetailsTab = "overview" | "access" | "hr";

export function UserDetailsDrawer({
  open,
  user,
  onOpenChange,
}: {
  open: boolean;
  user: UserListItem | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [tab, setTab] = useState<UserDetailsTab>("overview");
  const [isTargetRoot, setIsTargetRoot] = useState(false);

  const title = useMemo(() => {
    if (!user) return "";
    const name = [user.lastName, user.firstName, user.middleName].filter(Boolean).join(" ");
    return name || user.userId;
  }, [user]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
            <DialogPrimitive.Content asChild>
              <motion.div
                initial={{ x: 60, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 60, opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={cn(
                  "fixed right-3 top-3 bottom-3 z-50 w-full max-w-[920px] border border-border/50 bg-surface shadow-2xl rounded-[32px]",
                  "flex flex-col overflow-hidden",
                )}
              >
                <div className="px-8 py-6 border-b border-border/40 flex items-center justify-between bg-card/5">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest mb-1">Пользователь</div>
                    <div className="text-[22px] font-bold leading-tight truncate text-foreground">
                      {title || user?.userId}
                    </div>
                  </div>
                  <Button
                    view="flat"
                    size="l"
                    onClick={() => onOpenChange(false)}
                    className="rounded-[12px] hover:bg-destructive/10 hover:text-destructive transition-colors"
                  >
                    <Icon data={Xmark} size={20} />
                  </Button>
                </div>

                <div className="px-8 pt-6 flex-1 overflow-y-auto custom-scrollbar">
                  <Tabs value={tab} onValueChange={(v) => setTab(v as UserDetailsTab)} className="h-full flex flex-col">
                    <TabsList className="bg-muted/30 p-1.5 rounded-[16px] w-fit border border-border/40">
                      <TabsTrigger value="overview" className="rounded-[12px] px-6 h-9 data-[state=active]:bg-surface data-[state=active]:shadow-sm">Общее</TabsTrigger>
                      <TabsTrigger value="access" className="rounded-[12px] px-6 h-9 data-[state=active]:bg-surface data-[state=active]:shadow-sm">Доступ</TabsTrigger>
                      <TabsTrigger value="hr" className="rounded-[12px] px-6 h-9 data-[state=active]:bg-surface data-[state=active]:shadow-sm">HR</TabsTrigger>
                    </TabsList>

                    <div className="flex-1 mt-6">
                      <TabsContent value="overview" className="m-0 focus-visible:outline-none">
                        <UserOverviewTab open={open} user={user} isTargetRoot={isTargetRoot} />
                      </TabsContent>

                      <TabsContent value="access" className="m-0 focus-visible:outline-none">
                        <UserAccessTab
                          open={open}
                          active={tab === "access"}
                          user={user}
                          onRootDetected={setIsTargetRoot}
                        />
                      </TabsContent>

                      <TabsContent value="hr" className="m-0 focus-visible:outline-none">
                        <UserHrTab open={open} active={tab === "hr"} user={user} />
                      </TabsContent>
                    </div>
                  </Tabs>
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
