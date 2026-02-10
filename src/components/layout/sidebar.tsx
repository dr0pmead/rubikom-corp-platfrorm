"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Briefcase, ChevronRight, Persons, FolderOpen, Shield, ListUl, Link, Gift, ChartBar } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import Image from "next/image";
import gsap from "gsap";
import { useAuthStore } from "@/lib/auth/store";
import { MenuGroup } from "./menu-group";
import { SettingsMenu } from "./settings-menu";
import { useTranslation } from "@/components/providers/i18n-provider";

interface SidebarProps {
  defaultCollapsed?: boolean;
  defaultExpandedGroups?: string[];
}

export function Sidebar({ defaultCollapsed = false, defaultExpandedGroups = ["hr", "admin"] }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(defaultExpandedGroups);
  const loaded = useAuthStore((s) => s.loaded);
  const permissions = useAuthStore((s) => s.permissions);
  const isRoot = permissions.includes("*");
  const { text } = useTranslation();
  const pathname = usePathname();

  const sidebarRef = useRef<HTMLElement>(null);
  const hoverIndicatorRef = useRef<HTMLDivElement>(null);

  const hrGroup = useMemo(
    () => ({
      id: "hr",
      title: text("sidebar", "group_hr"),
      icon: Briefcase,
      items: [
        { icon: Persons, label: text("sidebar", "hr_employees"), href: "/users", permission: "users.read" },
        { icon: FolderOpen, label: text("sidebar", "hr_fields"), href: "/hr/fields", permission: "hr.fields.read" },
        { icon: Briefcase, label: text("sidebar", "hr_structure"), href: "/organization", permission: "organization.nodes.read" },
      ],
    }),
    [text]
  );

  const adminGroup = useMemo(
    () => ({
      id: "admin",
      title: text("sidebar", "group_admin"),
      icon: Shield,
      items: [
        { icon: Shield, label: text("sidebar", "admin_access"), href: "/admin/access", permission: "access.roles.read" },
        { icon: ListUl, label: text("sidebar", "admin_lists"), href: "/admin/lists", permission: "meta.lists.read" },
        { icon: Link, label: text("sidebar", "admin_integrations"), href: "/admin/integrations", permission: "integration.admin.read" },
        { icon: Gift, label: text("sidebar", "admin_loyalty"), href: "/admin/loyalty", permission: "loyalty.graph_rules.read" },
      ],
    }),
    [text]
  );

  // Standalone leaderboard item
  const leaderboardItem = useMemo(
    () => ({
      icon: ChartBar,
      label: text("sidebar", "admin_leaderboard"),
      href: "/leaderboard",
      permission: "loyalty.graph_rules.read",
    }),
    [text]
  );

  useEffect(() => {
    if (!sidebarRef.current) return;

    const labels = sidebarRef.current.querySelectorAll(".sidebar-label");
    const arrows = sidebarRef.current.querySelectorAll(".sidebar-arrow");

    if (isCollapsed) {
      gsap.to(labels, {
        opacity: 0,
        x: -10,
        duration: 0.2,
        ease: "power2.out",
        stagger: 0.02,
      });
      gsap.to(arrows, {
        opacity: 0,
        duration: 0.2,
        ease: "power2.out",
      });
      return;
    }

    gsap.fromTo(
      labels,
      { opacity: 0, x: -10 },
      {
        opacity: 1,
        x: 0,
        duration: 0.3,
        ease: "power2.out",
        stagger: 0.02,
        delay: 0.1,
      }
    );
    gsap.fromTo(
      arrows,
      { opacity: 0 },
      {
        opacity: 1,
        duration: 0.3,
        ease: "power2.out",
        delay: 0.1,
      }
    );
  }, [isCollapsed]);

  const toggleCollapse = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem("sidebar-collapsed", String(newState));
    document.cookie = `sidebar-collapsed=${newState}; path=/; max-age=31536000`;
  };

  const toggleGroup = (groupId: string) => {
    const newExpandedGroups = expandedGroups.includes(groupId)
      ? expandedGroups.filter((id) => id !== groupId)
      : [...expandedGroups, groupId];

    setExpandedGroups(newExpandedGroups);
    localStorage.setItem("sidebar-expanded-groups", JSON.stringify(newExpandedGroups));
    document.cookie = `sidebar-expanded-groups=${JSON.stringify(newExpandedGroups)}; path=/; max-age=31536000`;
  };

  const resolveItems = <T extends { permission?: string }>(items: T[]): T[] =>
    items.filter((item) => {
      const required = item.permission;
      if (!required) return true;
      if (!loaded) return false;
      if (isRoot) return true;
      return permissions.includes(required);
    });

  return (
    <div className="h-screen">
      <aside
        ref={sidebarRef}
        suppressHydrationWarning
        className={`
          relative
          h-full flex flex-col bg-surface transition-all duration-300 ease-out
          ${isCollapsed ? "w-[72px]" : "w-[280px]"}
        `}
        style={{
          boxShadow: "0 4px 16px 0 rgb(0 0 0 / 0.08)",
          scrollbarWidth: "none",
        }}
      >
        <div
          ref={hoverIndicatorRef}
          className="absolute pointer-events-none rounded-[12px]"
          style={{
            opacity: 0,
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            backdropFilter: "blur(8px)",
            zIndex: 1,
          }}
        />

        <div className="h-[56px] px-4 border-b border-border/50 flex items-center gap-3">
          <div suppressHydrationWarning>
            <button
              onClick={toggleCollapse}
              className="menu-item-hover cursor-pointer flex-shrink-0 w-9 h-9 rounded-[10px] flex items-center justify-center transition-colors relative z-10"
              aria-label={isCollapsed ? text("sidebar", "expand_menu") : text("sidebar", "collapse_menu")}
              type="button"
            >
              <Icon data={ChevronRight} size={20} className={`text-foreground/70 transition-transform ${isCollapsed ? "" : "rotate-180"}`} />
            </button>
          </div>

          {!isCollapsed && (
            <div className="flex items-center gap-2 overflow-hidden" suppressHydrationWarning>
              <Image src="/logo.svg" alt="RPlus" width={100} height={32} className="flex-shrink-0 transition-none" />
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1" style={{ scrollbarWidth: "none" }} suppressHydrationWarning>
          {(() => {
            const visibleItems = resolveItems(hrGroup.items);
            if (visibleItems.length === 0) return null;
            return (
              <MenuGroup
                key={hrGroup.id}
                {...hrGroup}
                items={visibleItems}
                isExpanded={expandedGroups.includes(hrGroup.id)}
                isCollapsed={isCollapsed}
                onToggle={() => toggleGroup(hrGroup.id)}
              />
            );
          })()}

          {(() => {
            const visibleItems = resolveItems(adminGroup.items);
            if (visibleItems.length === 0) return null;
            return (
              <MenuGroup
                key={adminGroup.id}
                {...adminGroup}
                items={visibleItems}
                isExpanded={expandedGroups.includes(adminGroup.id)}
                isCollapsed={isCollapsed}
                onToggle={() => toggleGroup(adminGroup.id)}
              />
            );
          })()}

          {/* Standalone Leaderboard Item */}
          {(() => {
            const hasPermission = !leaderboardItem.permission || !loaded || isRoot || permissions.includes(leaderboardItem.permission);
            if (!hasPermission) return null;
            const isActive = pathname === leaderboardItem.href || pathname.startsWith(leaderboardItem.href + "/");
            return (
              <a
                href={leaderboardItem.href}
                className={`
                  menu-item-hover relative
                  flex items-center gap-3 px-3 py-3 rounded-[12px]
                  transition-all duration-200 cursor-pointer
                  ${isActive
                    ? 'text-foreground bg-[var(--g-color-base-selection)] active-item'
                    : 'text-foreground/70 hover:text-foreground'
                  }
                `}
                style={{ zIndex: isActive ? 10 : 2 }}
              >
                <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center ml-0.5">
                  <Icon data={leaderboardItem.icon} size={20} />
                </div>
                {!isCollapsed && (
                  <span className="text-[14px] font-medium whitespace-nowrap flex-1 sidebar-label">
                    {leaderboardItem.label}
                  </span>
                )}
              </a>
            );
          })()}
        </nav>

        <div className="px-3 py-2 border-t border-border/50">
          <SettingsMenu isCollapsed={isCollapsed} />
        </div>
      </aside>
    </div>
  );
}
