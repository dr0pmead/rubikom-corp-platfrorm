"use client";

import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { GlobalTopSidebar } from "./global-top-sidebar";
import { RightRail } from "./right-rail";
import type { MiniAction } from "./mini-actions";
import type { UserSummary } from "./users-list";
import { Bell, Comments, Moon } from "@gravity-ui/icons";
import { OverlayScrollbarsComponent } from "overlayscrollbars-react";
import { AppFooter } from "./AppFooter";

interface AppShellProps {
  children: ReactNode;
  defaultCollapsed?: boolean;
  defaultExpandedGroups?: string[];
  miniActions?: MiniAction[];
  usersListVisible?: boolean;
  users?: UserSummary[];
}

const DEFAULT_ACTIONS: MiniAction[] = [
  { id: "alerts", icon: Bell, label: "Уведомления" },
  { id: "theme", icon: Moon, label: "Тема" },
  { id: "chat", icon: Comments, label: "Чат" },
];

export function AppShell({
  children,
  defaultCollapsed = false,
  defaultExpandedGroups = ["hr", "admin"],
  miniActions = DEFAULT_ACTIONS,
  usersListVisible = false,
  users = [],
}: AppShellProps) {
  return (
    <div
      className="flex h-screen w-screen overflow-hidden bg-background"
      style={{
        ["--right-rail-width" as never]: "88px",
        ["--topbar-height" as never]: "56px",
      }}
    >
      <Sidebar defaultCollapsed={defaultCollapsed} defaultExpandedGroups={defaultExpandedGroups} />
      <OverlayScrollbarsComponent
        className="relative min-w-0 flex-1"
        options={{
          scrollbars: {
            autoHide: "leave",
            autoHideDelay: 300,
            theme: "os-theme-rplus",
          },
        }}
        defer
      >
        <div className="min-w-0 min-h-full flex flex-col">
          {/* TopBar scrolls with content (Not sticky) */}
          <div className="h-[56px] bg-surface flex-none z-30">
            <GlobalTopSidebar />
          </div>
          <div className="flex-1">
            {children}
          </div>
          <AppFooter style={{ paddingRight: "calc(32px + var(--right-rail-width, 0px))" }} />
        </div>
      </OverlayScrollbarsComponent>

      <div
        className="pointer-events-none fixed right-0 z-40"
        style={{ top: "var(--topbar-height)", height: "calc(100vh - var(--topbar-height))" }}
      >
        <div className="pointer-events-auto h-full">
          <RightRail actions={miniActions} usersVisible={usersListVisible} users={users} />
        </div>
      </div>
    </div>
  );
}
