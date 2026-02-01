"use client";

export interface UserSummary {
  id: string;
  name: string;
  initials: string;
  online?: boolean;
}

interface UsersListProps {
  visible: boolean;
  users?: UserSummary[];
}

export function UsersList({ visible, users = [] }: UsersListProps) {
  if (!visible) return null;

  return (
    <div className="flex flex-col items-center gap-2 p-2">
      {users.map((user) => (
        <div key={user.id} className="relative">
          <div
            className="h-8 w-8 rounded-[12px] bg-surface flex items-center justify-center text-[11px] font-medium text-foreground/70"
            title={user.name}
          >
            {user.initials}
          </div>
          {user.online ? (
            <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-surface bg-green-500" />
          ) : null}
        </div>
      ))}
    </div>
  );
}
