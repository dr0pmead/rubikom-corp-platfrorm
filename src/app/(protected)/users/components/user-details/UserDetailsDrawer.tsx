"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import React, { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button, Icon } from "@gravity-ui/uikit";
import { Xmark } from "@gravity-ui/icons";
import { cn } from "@/lib/utils";
import { UserHrTab } from "./UserHrTab";
import { useUserDetailsStore } from "./store";

export function UserDetailsDrawer() {
  const { isOpen, selectedUser, activeTab, closeUser } = useUserDetailsStore();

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
                <DialogPrimitive.Title className="sr-only">Личное дело сотрудника</DialogPrimitive.Title>
                <div className="flex-none px-6 py-5 border-b border-border/40 bg-background/80 backdrop-blur-md flex items-center justify-between sticky top-0 z-10">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Личное дело</div>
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

                <div className="flex-1 min-h-0 bg-background">
                  <UserHrTab open={isOpen} active={activeTab === "hr"} user={selectedUser} />
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
