"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/rplus-ui/Button";
import { Icon, Text } from "@gravity-ui/uikit";
import { useAuthStore } from "@/lib/auth/store";
import { Input } from "@/components/rplus-ui/Input";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { PageFilters } from "@/components/rplus-ui/PageFilters";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { Magnifier, Plus, Gear, ListUl } from "@gravity-ui/icons";
import { Permissions } from "@/lib/access/permissions";
import { AccessGate } from "@/components/auth/AccessGate";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import { RegistryTableSettings } from "@/components/rplus-ui/registry/RegistryTableSettings";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { useUsersTable } from "./components/UsersTable/useUsersTable";
import { UserCircle } from "lucide-react";

import { getHrCustomFieldDefinitions } from "@/lib/hr/api";
import type { HrCustomFieldDefinition } from "@/lib/hr/api/types";

export default function UsersPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reloadToken, setReloadToken] = useState(0);

  // Custom fields state
  const [customFieldsDefs, setCustomFieldsDefs] = useState<HrCustomFieldDefinition[]>([]);

  // Settings state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<string[]>([]); // Empty initially -> all visible by default logic below if needed, or better initialize all.

  const currentPermissions = useAuthStore(s => s.permissions);

  const normalizedQuery = useMemo(() => query.trim().toLowerCase(), [query]);

  const { data, isLoading, error } = useUsersTable(normalizedQuery, statusFilter, reloadToken);

  // Load custom fields definitions
  useEffect(() => {
    getHrCustomFieldDefinitions().then(defs => {
      setCustomFieldsDefs(defs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    }).catch(console.error);
  }, []);

  // Column Definitions
  const baseColumns: RegistryColumn[] = [
    { id: "name", label: "Сотрудник", width: "1.5fr" },
    { id: "login", label: "Логин", width: "150px" },
    { id: "email", label: "Email", width: "1.2fr" },
    { id: "phone", label: "Телефон", width: "150px" },
    { id: "org", label: "Организация", width: "1.5fr" },
    { id: "position", label: "Должность", width: "1.2fr" },
    { id: "status", label: "Статус", width: "120px", align: "right" },
  ];

  const allColumns = useMemo(() => {
    const baseIds = new Set(baseColumns.map(c => c.id));
    const customCols: RegistryColumn[] = customFieldsDefs
      .filter(def => !baseIds.has(def.key)) // Prevent duplicate keys
      .map(def => ({
        id: def.key,
        label: def.label,
        width: "1fr",
      }));
    return [...baseColumns, ...customCols];
  }, [customFieldsDefs]);

  // Initialize visible columns if empty
  useEffect(() => {
    if (visibleColumns.length === 0 && allColumns.length > 0) {
      // Default to base columns only initially to avoid clutter? 
      // Or all? Let's default to base columns for cleanliness.
      setVisibleColumns(baseColumns.map(c => c.id));
    }
  }, [allColumns.length]); // Re-run when cols loaded

  // Filter columns for table
  const tableColumns = useMemo(() => {
    if (visibleColumns.length === 0) return baseColumns; // Fallback
    return allColumns.filter(c => visibleColumns.includes(c.id));
  }, [visibleColumns, allColumns]);


  // Filters definition
  const filters = [
    {
      id: "status",
      label: "Статус",
      value: statusFilter,
      onChange: setStatusFilter,
      width: 200,
      options: [
        { value: "all", label: "Все" },
        { value: "active", label: "Активные" },
        { value: "blocked", label: "Заблокированные" },
      ],
    },
  ];

  // Map data to RegistryTable rows
  const rows: RegistryRowModel[] = useMemo(() => {
    return data.map((u) => {
      // Status Badge Logic
      let statusBadge: { text: string; tone: "success" | "danger" | "neutral" | "warning" } = { text: "Неактивен", tone: "neutral" };
      if (u.isBlocked) {
        statusBadge = { text: "Заблокирован", tone: "danger" };
      } else if (u.isActive) {
        statusBadge = { text: "Активен", tone: "success" };
      }

      // Base Data Cells
      const baseCells = {
        name: {
          type: "text" as const,
          text: `${u.lastName} ${u.firstName}`,
          secondaryText: u.middleName || undefined,
          tone: "strong" as const,
          icon: UserCircle
        },
        login: { type: "text" as const, text: u.login, subtext: "Логин" },
        email: { type: "text" as const, text: u.email, subtext: "Email" },
        phone: { type: "text" as const, text: u.phone || "—", subtext: "Телефон" },
        org: {
          type: "text" as const,
          text: u.organization || "—",
          subtext: [u.division, u.department].filter(Boolean).join(" / ") || undefined
        },
        position: { type: "text" as const, text: u.position || "—" },
        status: {
          type: "badge" as const,
          text: statusBadge.text,
          tone: statusBadge.tone
        },
      };

      // Map custom fields cells
      // u.customFields is Record<string, any>
      const customCells = customFieldsDefs.reduce((acc, def) => {
        const val = u.customFields?.[def.key];
        let text = "—";
        if (val !== undefined && val !== null) {
          if (typeof val === 'object') text = JSON.stringify(val);
          else text = String(val);
        }
        acc[def.key] = { type: "text", text };
        return acc;
      }, {} as Record<string, any>);

      const fullCells = { ...baseCells, ...customCells };

      // Filter cells in order of tableColumns
      const cells = tableColumns.map(col => fullCells[col.id] || { type: "text", text: "" });

      return {
        id: u.userId,
        onOpen: () => router.push(`/users/${u.userId}`),
        cells: cells as any[],
      };
    });
  }, [data, router, tableColumns, customFieldsDefs]);

  return (
    <AccessGate
      capability={[Permissions.USERS_MANAGE, Permissions.USERS_READ]}
      fallback={
        <div className="p-8 flex flex-col items-center justify-center h-full text-center">
          <Text variant="header-2" color="danger">Access Denied</Text>
          <Text color="secondary" className="mt-2">You do not have the required permissions to view this page.</Text>
          <div className="mt-4 p-4 bg-muted rounded text-left text-xs font-mono max-w-md overflow-auto">
            <div>Required: {Permissions.USERS_MANAGE} OR {Permissions.USERS_READ}</div>
            <div>Available: {JSON.stringify(currentPermissions)}</div>
          </div>
        </div>
      }
    >
      <PageShell
        title="Пользователи"
        variant="transparent"
        search={
          <Input
            value={query}
            onUpdate={setQuery}
            placeholder="Поиск..."
            leadingIcon={Magnifier}
            size="l"
            clearable
            className="w-full"
          />
        }
        toolbar={
          <div className="flex items-center gap-3">
            <PageFilters filters={filters} />
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <ActionMenu
              align="end"
              side="bottom"
              trigger={
                <Button view="flat" size="l" className="h-[40px] w-[40px] p-0 flex items-center justify-center text-muted-foreground hover:text-foreground" title="Меню">
                  <Icon data={Gear} size={18} />
                </Button>
              }
              items={[
                [
                  {
                    label: "Настройка полей",
                    icon: Gear,
                    onClick: () => router.push("/users/fields")
                  },
                  {
                    label: "Настройка таблицы",
                    icon: ListUl,
                    onClick: () => setSettingsOpen(true)
                  }
                ]
              ]}
            />
            <Button size="l" onClick={() => router.push("/users/create")}>
              <Icon data={Plus} className="mr-2" />
              Новый сотрудник
            </Button>
          </div>
        }
      >
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-hidden rounded-xl border border-border bg-card">
            <RegistryTable
              columns={tableColumns}
              rows={rows}
              emptyState={
                <EmptyState
                  title="Пользователи не найдены"
                  description="Нет сотрудников, соответствующих критериям поиска."
                  action={<Button onClick={() => setReloadToken(x => x + 1)}>Обновить</Button>}
                />
              }
              className="h-full border-0"
            />
          </div>
        </div>

        <RegistryTableSettings
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          columns={allColumns}
          visibleIds={visibleColumns}
          onChange={setVisibleColumns}
        />
      </PageShell>
    </AccessGate>
  );
}
