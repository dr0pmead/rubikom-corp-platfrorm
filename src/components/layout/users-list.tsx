"use client";

import { cn } from "@/lib/utils";

export interface UserSummary {
  id: string;
  name: string;
  initials: string;
  online?: boolean;
  avatarUrl?: string; // Optional URL
}

interface UsersListProps {
  visible: boolean;
  users?: UserSummary[];
}

export function UsersList({ visible, users = [] }: UsersListProps) {
  if (!visible) return null;

  return (
    <div className="flex flex-col items-center gap-3 w-full px-2 py-2">
      {users.map((user) => (
        <button
          key={user.id}
          className="relative group"
          title={user.name}
        >
          <div
            className={cn(
              "h-10 w-10 rounded-[14px] bg-muted/40 group-hover:bg-card overflow-hidden",
              "flex items-center justify-center text-[13px] font-semibold text-foreground/80 transition-all"
            )}
          >
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
            ) : (
              user.initials
            )}
          </div>
          {user.online && (
            <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-[2px] border-background bg-emerald-500" />
          )}
        </button>
      ))}
    </div>
  );
}
