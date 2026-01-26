import React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@gravity-ui/uikit";
import { ArrowUp, ArrowDown, Gear } from "@gravity-ui/icons";
import { format } from "date-fns";
import type { UserListItem } from "./types";

// --- Helpers (Duplicated for isolation) ---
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

// --- Header Component ---
const Header = ({ column, title }: { column: any; title: string }) => {
    const sorted = column.getIsSorted();
    return (
        <div
            className="flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors"
            onClick={column.getToggleSortingHandler()}
        >
            <span>{title}</span>
            {sorted === "asc" && <Icon data={ArrowUp} size={12} className="text-primary" />}
            {sorted === "desc" && <Icon data={ArrowDown} size={12} className="text-primary" />}
        </div>
    );
};

export const getTanStackColumns = (
    onOpenSettings?: () => void
): ColumnDef<UserListItem>[] => [
        {
            id: "user",
            accessorFn: (row) => fullName(row), // For sorting
            size: 250,
            header: ({ column }) => (
                <div className="flex items-center gap-2">
                    {onOpenSettings && (
                        <button className="p-1 hover:text-foreground text-muted-foreground transition-colors" onClick={(e) => { e.stopPropagation(); onOpenSettings(); }}>
                            <Icon data={Gear} size={14} />
                        </button>
                    )}
                    <Header column={column} title="Пользователь" />
                </div>
            ),
            cell: ({ row }) => {
                const u = row.original;
                return (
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
                )
            }
        },
        {
            id: "iin",
            accessorKey: "iin",
            size: 140,
            header: ({ column }) => <Header column={column} title="ИИН" />,
            cell: ({ getValue }) => <span className="font-mono text-[13px] text-foreground/90">{getValue() as string || "—"}</span>,
        },
        {
            id: "gender",
            accessorKey: "gender",
            size: 100,
            header: ({ column }) => <Header column={column} title="Пол" />,
            cell: ({ getValue }) => {
                const v = getValue() as string;
                return <span className="text-[13px] text-foreground/90">{v === "Male" ? "Муж" : v === "Female" ? "Жен" : "—"}</span>;
            },
        },
        {
            id: "birthDate",
            accessorKey: "birthDate",
            size: 140,
            header: ({ column }) => <Header column={column} title="Дата рождения" />,
            cell: ({ getValue }) => <span className="font-mono text-[13px] text-foreground/90">{formatDate(getValue() as string).date}</span>,
        },
        {
            id: "hireDate",
            accessorKey: "hireDate",
            size: 140,
            header: ({ column }) => <Header column={column} title="Дата приёма" />,
            cell: ({ getValue }) => <span className="font-mono text-[13px] text-foreground/90">{formatDate(getValue() as string).date}</span>,
        },
        {
            id: "organization",
            accessorKey: "organization",
            size: 200,
            header: ({ column }) => <Header column={column} title="Организация" />,
            cell: ({ getValue }) => <span className="truncate text-[13px] font-medium text-foreground">{getValue() as string || "—"}</span>,
        },
        {
            id: "division",
            accessorKey: "division",
            size: 200,
            header: ({ column }) => <Header column={column} title="Подразделение" />,
            cell: ({ getValue }) => <span className="truncate text-[13px] text-muted-foreground">{getValue() as string || "—"}</span>,
        },
        {
            id: "department",
            accessorKey: "department",
            size: 200,
            header: ({ column }) => <Header column={column} title="Отдел" />,
            cell: ({ getValue }) => <span className="truncate text-[13px] text-muted-foreground">{getValue() as string || "—"}</span>,
        },
        {
            id: "position",
            accessorKey: "position",
            size: 200,
            header: ({ column }) => <Header column={column} title="Должность" />,
            cell: ({ getValue }) => <span className="truncate text-[13px] font-medium text-foreground">{getValue() as string || "—"}</span>,
        },
        {
            id: "email",
            accessorKey: "email",
            size: 200,
            header: ({ column }) => <Header column={column} title="Email" />,
            cell: ({ getValue }) => <span className="truncate text-[13px] font-mono text-foreground">{getValue() as string}</span>,
        },
        {
            id: "phone",
            accessorKey: "phone",
            size: 160,
            header: ({ column }) => <Header column={column} title="Телефон" />,
            cell: ({ getValue }) => <span className="truncate text-[13px] font-mono text-foreground/80">{getValue() as string || "—"}</span>,
        },
        {
            id: "login",
            accessorKey: "login",
            size: 140,
            header: ({ column }) => <Header column={column} title="Логин" />,
            cell: ({ getValue }) => <span className="truncate text-[13px] font-mono text-muted-foreground/60">{getValue() as string}</span>,
        },
        {
            id: "status",
            accessorKey: "status",
            size: 120,
            header: ({ column }) => <Header column={column} title="Статус" />,
            cell: ({ row }) => <div className="flex justify-start">{statusBadge(row.original)}</div>,
        },
        {
            id: "created",
            accessorKey: "createdAt",
            // No size defined -> Auto
            header: ({ column }) => <Header column={column} title="Создан" />,
            cell: ({ getValue }) => {
                const v = formatDate(getValue() as string);
                return (
                    <div className="text-left leading-[1.3]">
                        <div className="text-[12px] font-medium text-foreground/90">{v.date}</div>
                        {v.time ? <div className="text-[11px] text-muted-foreground/60 font-mono">{v.time}</div> : null}
                    </div>
                );
            },
        },
    ];
