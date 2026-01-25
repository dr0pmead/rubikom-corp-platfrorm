import React from "react";
import type { TableColumnConfig } from "@gravity-ui/uikit";
import { Badge } from "@/components/ui/badge";
import type { UserListItem } from "./types";
import { format } from "date-fns";

function initials(user: UserListItem): string {
  const first = (user.firstName ?? "").trim().slice(0, 1);
  const last = (user.lastName ?? "").trim().slice(0, 1);
  const login = (user.login ?? "").trim().slice(0, 2);
  const v = `${last}${first}`.trim();
  return (v.length > 0 ? v : login).toUpperCase();
}

function fullName(user: UserListItem): string {
  const name = [user.lastName, user.firstName, user.middleName].filter(Boolean).join(" ").trim();
  return name.length > 0 ? name : user.login || "—";
}

function shortId(id: string): string {
  const v = (id ?? "").trim();
  if (!v) return "—";
  if (v.length <= 12) return v;
  return `${v.slice(0, 8)}…${v.slice(-4)}`;
}

function formatDate(value?: string | null): { date: string; time: string } {
  if (!value) return { date: "—", time: "" };
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return { date: "—", time: "" };
  return {
    date: format(dt, "dd.MM.yyyy"),
    time: format(dt, "HH:mm"),
  };
}

function statusBadge(user: UserListItem) {
  if (user.isBlocked) return <Badge variant="destructive">Заблокирован</Badge>;
  if (user.isActive) return <Badge variant="success">Активен</Badge>;
  return <Badge variant="secondary">{user.status || "—"}</Badge>;
}

export const getUserColumns = (): TableColumnConfig<UserListItem>[] => [
  {
    id: "user",
    name: "Пользователь",
    meta: { sortable: true },
    width: 380,
    template: (u) => (
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-9 w-9 rounded-[12px] bg-[var(--ui-color-bg-content-secondary)] border border-border flex items-center justify-center text-xs font-semibold text-foreground/80 shrink-0">
          {initials(u)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-foreground">{fullName(u)}</div>
          <div className="truncate text-[12px] text-foreground/55">
            <span className="font-mono">{u.login || "—"}</span>
            {u.email ? <span className="ml-2">{u.email}</span> : null}
          </div>
          <div className="truncate text-[12px] text-foreground/40 font-mono">ID: {shortId(u.userId)}</div>
        </div>
      </div>
    ),
  },
  {
    id: "account",
    name: "Учётная запись",
    width: 380,
    template: (u) => (
      <div className="min-w-0">
        <div className="truncate text-[13px] text-foreground font-mono">{u.login || "—"}</div>
        <div className="truncate text-[12px] text-foreground/50">{u.email || "—"}</div>
      </div>
    ),
  },
  {
    id: "status",
    name: "Статус",
    meta: { sortable: true },
    width: 150,
    align: "end",
    template: (u) => <div className="flex justify-end">{statusBadge(u)}</div>,
  },
  {
    id: "created",
    name: "Создан",
    meta: { sortable: true },
    width: 160,
    align: "end",
    template: (u) => {
      const v = formatDate(u.createdAt);
      return (
        <div className="text-right leading-[1.15]">
          <div className="text-[13px] text-foreground/70">{v.date}</div>
          {v.time ? <div className="text-[12px] text-foreground/40 font-mono">{v.time}</div> : null}
        </div>
      );
    },
  },
  {
    id: "updated",
    name: "Обновлён",
    width: 160,
    align: "end",
    template: (u) => {
      const v = formatDate(u.updatedAt);
      return (
        <div className="text-right leading-[1.15]">
          <div className="text-[13px] text-foreground/70">{v.date}</div>
          {v.time ? <div className="text-[12px] text-foreground/40 font-mono">{v.time}</div> : null}
        </div>
      );
    },
  },
];
