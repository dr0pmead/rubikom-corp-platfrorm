"use client";

import { GeneralMiniActions, type MiniAction } from "./mini-actions";
import { UsersRailWidget } from "./users-rail-widget";
import type { UserSummary } from "./users-list";
import { Person } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";

interface RightRailProps {
  actions: MiniAction[];
  usersVisible: boolean;
  onToggleUsers?: () => void;
  users?: UserSummary[]; // Optional override
}

export function RightRail({ actions, usersVisible, onToggleUsers, users }: RightRailProps) {
  return (
    <aside className="w-full h-full flex flex-col items-center pb-4 gap-2 pointer-events-none">
      <div className="h-[56px] w-full flex items-center justify-center shrink-0">
        <button
          onClick={onToggleUsers}
          className={`h-10 w-10 flex items-center justify-center rounded-xl transition-colors pointer-events-auto ${usersVisible
              ? "bg-brand-500/10 text-brand-500 hover:bg-brand-500/20"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            }`}
        >
          <Icon data={Person} size={20} />
        </button>
      </div>

      <div className="pointer-events-auto">
        <GeneralMiniActions actions={actions} />
      </div>

      <UsersRailWidget visible={usersVisible} users={users} />
    </aside>
  );
}
