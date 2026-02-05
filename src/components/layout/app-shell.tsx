"use client";

import { type ReactNode, useMemo, useState } from "react";
import { Bell, Comments, Globe, Moon } from "@gravity-ui/icons";
import { OverlayScrollbarsComponent } from "overlayscrollbars-react";
import { useTranslation } from "@/components/providers/i18n-provider";
import { AppFooter } from "./AppFooter";
import { GlobalTopSidebar } from "./global-top-sidebar";
import type { MiniAction } from "./mini-actions";
import { RightRail } from "./right-rail";
import { Sidebar } from "./sidebar";
import type { UserSummary } from "./users-list";

interface AppShellProps {
  children: ReactNode;
  defaultCollapsed?: boolean;
  defaultExpandedGroups?: string[];
  miniActions?: MiniAction[];
  usersListVisible?: boolean;
  users?: UserSummary[];
}

 

export function AppShell({
  children,
  defaultCollapsed = false,
  defaultExpandedGroups = ["hr", "admin"],
  miniActions, // Allow override, but default will be computed internally if missing
  usersListVisible = true,
  users,
}: AppShellProps) {
  const [isUsersVisible, setIsUsersVisible] = useState(usersListVisible);
  const { i18n, text } = useTranslation();

  const toggleLanguage = () => {
    const current = i18n.lang;
    const next = current === "ru" ? "en" : "ru";
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000`; // 1 year
    window.location.reload();
  };

  const defaultActions = useMemo<MiniAction[]>(
    () => [
      { id: "alerts", icon: Bell, label: text("right_rail", "notifications") },
      { id: "theme", icon: Moon, label: text("right_rail", "theme") },
      {
        id: "lang",
        icon: Globe,
        label: i18n.lang === "ru" ? "English" : "Русский",
        onClick: toggleLanguage,
      },
      { id: "chat", icon: Comments, label: text("right_rail", "chat") },
    ],
    [i18n.lang, text],
  );

  const actions = miniActions || defaultActions;

  return (
    <div
      className="flex h-screen w-screen overflow-hidden bg-background"
      style={{
        ["--topbar-height" as never]: "56px",
      }}
    >
      <Sidebar defaultCollapsed={defaultCollapsed} defaultExpandedGroups={defaultExpandedGroups} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <OverlayScrollbarsComponent
          className="relative flex-1"
          options={{
            scrollbars: {
              autoHide: "leave",
              autoHideDelay: 300,
              theme: "os-theme-rplus",
            },
          }}
          defer
        >
          {/* Container */}
          <div className="min-w-0 min-h-full flex flex-col">
            {/* TopBar scrolls with content, FULL WIDTH (overlaps under RightRail) */}
            <div className="h-[56px] bg-surface flex-none z-30">
              <GlobalTopSidebar />
            </div>

            {/* Content Area with Padding for RightRail */}
            <div className="flex-1 flex flex-col pr-[72px]">
              {children}
            </div>

            {/* Footer with Padding for RightRail */}
            <div className="pr-[72px]">
              <AppFooter />
            </div>
          </div>
        </OverlayScrollbarsComponent>
      </div>

      {/* Right Rail - Fixed Overlay */}
      <div className="fixed top-0 right-0 h-screen w-[72px] z-50 pointer-events-none">
        <RightRail
          actions={actions}
          usersVisible={isUsersVisible}
          onToggleUsers={() => setIsUsersVisible(!isUsersVisible)}
          users={users}
        />
      </div>
    </div>
  );
}
