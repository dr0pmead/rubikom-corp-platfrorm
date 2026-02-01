"use client";

import { GeneralMiniActions, type MiniAction } from "./mini-actions";
import { UsersList, type UserSummary } from "./users-list";

interface RightRailProps {
  actions: MiniAction[];
  usersVisible: boolean;
  users?: UserSummary[];
}

export function RightRail({ actions, usersVisible, users = [] }: RightRailProps) {
  return (
    <aside className="w-[88px] bg-transparent">
      <div className="flex h-full flex-col items-center justify-between py-4">
        <GeneralMiniActions actions={actions} />
        <UsersList visible={usersVisible} users={users} />
      </div>
    </aside>
  );
}
