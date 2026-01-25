"use client";

import React, { useMemo, useState } from "react";
import { Button, Icon, Select, TextInput } from "@gravity-ui/uikit";
import { ArrowRotateRight, Magnifier, Plus } from "@gravity-ui/icons";
import type { UserListItem } from "./components/UsersTable/types";
import { UsersTable } from "./components/UsersTable/UsersTable";
import { CreateUserDialog } from "./components/create-user/CreateUserDialog";
import { UserDetailsDrawer } from "./components/user-details/UserDetailsDrawer";

export default function UsersPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(["all"]);
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<UserListItem | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const normalizedQuery = useMemo(() => query.trim().toLowerCase(), [query]);

  return (
    <div className="h-full p-6 flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-tight text-foreground">Пользователи</h1>
            <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-[12px] font-medium text-zinc-500">
              Всего: {totalCount}
            </span>
          </div>
          <p className="text-sm text-foreground/60">
            Управление сотрудниками: учётные записи (Auth), базовые профили (Users) и доступ (Access).
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-[320px]">
            <TextInput
              placeholder="Поиск по ФИО, логину, email…"
              hasClear
              size="l"
              value={query}
              onUpdate={setQuery}
              startContent={<Icon data={Magnifier} className="text-foreground/50 ml-1" />}
              className="w-full"
            />
          </div>

          <div className="w-[180px]">
            <Select
              value={statusFilter}
              onUpdate={setStatusFilter}
              size="l"
              width="max"
              options={[
                { value: "all", content: "Все статусы" },
                { value: "active", content: "Активные" },
                { value: "blocked", content: "Заблокированные" },
              ]}
            />
          </div>

          <Button view="flat" size="l" className="w-[36px] px-0" onClick={() => setReloadToken((x) => x + 1)}>
            <Icon data={ArrowRotateRight} size={16} />
          </Button>

          <Button view="action" size="l" className="px-6" onClick={() => setCreateOpen(true)}>
            <Icon data={Plus} size={16} className="mr-2" />
            Создать
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <UsersTable
          query={normalizedQuery}
          statusFilter={statusFilter[0]}
          reloadToken={reloadToken}
          onOpenUser={(u) => setSelected(u)}
          onCreateUser={() => setCreateOpen(true)}
          onTotalChange={setTotalCount}
        />
      </div>

      <CreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(user) => {
          setSelected(user);
          setReloadToken((x) => x + 1);
          setCreateOpen(false);
        }}
      />

      <UserDetailsDrawer
        open={!!selected}
        user={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}

