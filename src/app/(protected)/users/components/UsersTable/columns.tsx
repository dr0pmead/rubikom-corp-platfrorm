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

import { SortableHeader } from "./SortableHeader";

import { ResizeHandle } from "./ResizeHandle";

export const getUserColumns = (
  sortState: TableSortState | undefined,
  onSort: (columnId: string) => void,
  columnWidths: Record<string, number> = {},
  onResize: (id: string, newWidth: number) => void = () => { },
  onReset: (id: string) => void = () => { }
): TableColumnConfig<UserListItem>[] => {
  const currentSort = sortState?.[0];

  return [
    {
      id: "user",
      name: "Пользователь",
      meta: { sortable: false },
      width: columnWidths["user"] || undefined, // This is managed by UsersTable manually but good as fallback
      template: (u) => (
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground/80 shrink-0 border border-border/40">
            {initials(u)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-foreground leading-tight">{fullName(u)}</div>
            <div className="truncate text-xs text-muted-foreground mt-0.5 font-medium">
              ID: <span className="font-mono text-[11px] opacity-70">{shortId(u.userId)}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "iin",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="ИИН" activeOrder={currentSort?.column === "iin" ? currentSort.order : undefined} onClick={() => onSort("iin")} />
          <ResizeHandle width={columnWidths["iin"] || 140} onResize={(w) => onResize("iin", w)} onReset={() => onReset("iin")} />
        </div>
      ),
      width: columnWidths["iin"] || 140,
      meta: { sortable: false },
      template: (u) => <span className="font-mono text-[13px] text-foreground/90">{u.iin || "—"}</span>,
    },
    {
      id: "gender",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Пол" activeOrder={currentSort?.column === "gender" ? currentSort.order : undefined} onClick={() => onSort("gender")} />
          <ResizeHandle width={columnWidths["gender"] || 100} onResize={(w) => onResize("gender", w)} onReset={() => onReset("gender")} />
        </div>
      ),
      width: columnWidths["gender"] || 100,
      meta: { sortable: false },
      template: (u) => <span className="text-[13px] text-foreground/90">{u.gender === "Male" ? "Муж" : u.gender === "Female" ? "Жен" : "—"}</span>,
    },
    {
      id: "birthDate",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Дата рождения" activeOrder={currentSort?.column === "birthDate" ? currentSort.order : undefined} onClick={() => onSort("birthDate")} />
          <ResizeHandle width={columnWidths["birthDate"] || 140} onResize={(w) => onResize("birthDate", w)} onReset={() => onReset("birthDate")} />
        </div>
      ),
      width: columnWidths["birthDate"] || 140,
      meta: { sortable: false },
      template: (u) => <span className="font-mono text-[13px] text-foreground/90">{formatDate(u.birthDate).date}</span>,
    },
    {
      id: "hireDate",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Дата приёма" activeOrder={currentSort?.column === "hireDate" ? currentSort.order : undefined} onClick={() => onSort("hireDate")} />
          <ResizeHandle width={columnWidths["hireDate"] || 140} onResize={(w) => onResize("hireDate", w)} onReset={() => onReset("hireDate")} />
        </div>
      ),
      width: columnWidths["hireDate"] || 140,
      meta: { sortable: false },
      template: (u) => <span className="font-mono text-[13px] text-foreground/90">{formatDate(u.hireDate).date}</span>,
    },
    {
      id: "organization",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Организация" activeOrder={currentSort?.column === "organization" ? currentSort.order : undefined} onClick={() => onSort("organization")} />
          <ResizeHandle width={columnWidths["organization"] || 200} onResize={(w) => onResize("organization", w)} onReset={() => onReset("organization")} />
        </div>
      ),
      width: columnWidths["organization"] || 200,
      meta: { sortable: false },
      template: (u) => <span className="truncate text-[13px] font-medium text-foreground">{u.organization || "—"}</span>,
    },
    {
      id: "division",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Подразделение" activeOrder={currentSort?.column === "division" ? currentSort.order : undefined} onClick={() => onSort("division")} />
          <ResizeHandle width={columnWidths["division"] || 200} onResize={(w) => onResize("division", w)} onReset={() => onReset("division")} />
        </div>
      ),
      width: columnWidths["division"] || 200,
      meta: { sortable: false },
      template: (u) => <span className="truncate text-[13px] text-muted-foreground">{u.division || "—"}</span>,
    },
    {
      id: "department",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Отдел" activeOrder={currentSort?.column === "department" ? currentSort.order : undefined} onClick={() => onSort("department")} />
          <ResizeHandle width={columnWidths["department"] || 200} onResize={(w) => onResize("department", w)} onReset={() => onReset("department")} />
        </div>
      ),
      width: columnWidths["department"] || 200,
      meta: { sortable: false },
      template: (u) => <span className="truncate text-[13px] text-muted-foreground">{u.department || "—"}</span>,
    },
    {
      id: "position",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Должность" activeOrder={currentSort?.column === "position" ? currentSort.order : undefined} onClick={() => onSort("position")} />
          <ResizeHandle width={columnWidths["position"] || 200} onResize={(w) => onResize("position", w)} onReset={() => onReset("position")} />
        </div>
      ),
      width: columnWidths["position"] || 200,
      meta: { sortable: false },
      template: (u) => <span className="truncate text-[13px] font-medium text-foreground">{u.position || "—"}</span>,
    },
    {
      id: "email",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Email" activeOrder={currentSort?.column === "email" ? currentSort.order : undefined} onClick={() => onSort("email")} />
          <ResizeHandle width={columnWidths["email"] || 200} onResize={(w) => onResize("email", w)} onReset={() => onReset("email")} />
        </div>
      ),
      width: columnWidths["email"] || 200,
      meta: { sortable: false },
      template: (u) => <span className="truncate text-[13px] font-mono text-foreground">{u.email}</span>,
    },
    {
      id: "phone",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Телефон" activeOrder={currentSort?.column === "phone" ? currentSort.order : undefined} onClick={() => onSort("phone")} />
          <ResizeHandle width={columnWidths["phone"] || 160} onResize={(w) => onResize("phone", w)} onReset={() => onReset("phone")} />
        </div>
      ),
      width: columnWidths["phone"] || 160,
      meta: { sortable: false },
      template: (u) => <span className="truncate text-[13px] font-mono text-foreground/80">{u.phone || "—"}</span>,
    },
    {
      id: "login",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Логин" activeOrder={currentSort?.column === "login" ? currentSort.order : undefined} onClick={() => onSort("login")} />
          <ResizeHandle width={columnWidths["login"] || 140} onResize={(w) => onResize("login", w)} onReset={() => onReset("login")} />
        </div>
      ),
      width: columnWidths["login"] || 140,
      meta: { sortable: false },
      template: (u) => <span className="truncate text-[13px] font-mono text-muted-foreground/60">{u.login}</span>,
    },
    {
      id: "status",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Статус" activeOrder={currentSort?.column === "status" ? currentSort.order : undefined} onClick={() => onSort("status")} />
          <ResizeHandle width={columnWidths["status"] || 120} onResize={(w) => onResize("status", w)} onReset={() => onReset("status")} />
        </div>
      ),
      meta: { sortable: false },
      meta: { sortable: false },
      width: columnWidths["status"] || 120,
      template: (u) => <div className="flex justify-start">{statusBadge(u)}</div>,
    },
    {
      id: "created",
      name: () => (
        <div className="flex items-center relative h-full group">
          <SortableHeader label="Создан" activeOrder={currentSort?.column === "created" ? currentSort.order : undefined} onClick={() => onSort("created")} />
        </div>
      ),
      meta: { sortable: false },
      // Width managed by table flex auto
      template: (u) => {
        const v = formatDate(u.createdAt);
        return (
          <div className="text-left leading-[1.3]">
            <div className="text-[12px] font-medium text-foreground/90">{v.date}</div>
            {v.time ? <div className="text-[11px] text-muted-foreground/60 font-mono">{v.time}</div> : null}
          </div>
        );
      },
    },
  ];
};

export const ALL_COLUMNS_CONFIG = [
  { id: "user", name: "Пользователь" },
  { id: "iin", name: "ИИН" },
  { id: "gender", name: "Пол" },
  { id: "birthDate", name: "Дата рождения" },
  { id: "hireDate", name: "Дата приёма" },
  { id: "organization", name: "Организация" },
  { id: "division", name: "Подразделение" },
  { id: "department", name: "Отдел" },
  { id: "position", name: "Должность" },
  { id: "email", name: "Email" },
  { id: "phone", name: "Телефон" },
  { id: "login", name: "Логин" },
  { id: "status", name: "Статус" },
  { id: "created", name: "Создан" },
];

export const DEFAULT_VISIBLE_COLUMNS = ["user", "organization", "department", "position", "email", "status", "created"];
