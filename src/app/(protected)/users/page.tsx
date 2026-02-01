"use client";

import React, { useMemo, useState } from "react";
import { Icon, TextInput, Text } from "@gravity-ui/uikit";
import { Select } from "@/components/rplus-ui/Select";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { ArrowRotateRight, Magnifier, Plus, Gear } from "@gravity-ui/icons";
import { motion, AnimatePresence } from "framer-motion";
import type { UserListItem } from "./components/UsersTable/types";
import { UsersTable } from "./components/UsersTable/UsersTable";
import { TableSettingsDialog } from "./components/UsersTable/TableSettingsDialog";
import { ALL_COLUMNS_CONFIG, DEFAULT_VISIBLE_COLUMNS } from "./components/UsersTable/columns";
import { CreateUserDialog } from "./components/create-user/CreateUserDialog";
import { UserDetailsDrawer } from "./components/user-details/UserDetailsDrawer";
import { cn } from "@/lib/utils";
import { useUserDetailsStore } from "./components/user-details/store";

// --- Types & Constants ---

// --- Components ---

export default function UsersPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(["all"]);
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Column Configuration State
  const [visibleColumns, setVisibleColumns] = useState<string[]>(DEFAULT_VISIBLE_COLUMNS);
  const [reloadToken, setReloadToken] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  // Store
  const { openUser } = useUserDetailsStore();

  // Load from LocalStorage on mount
  React.useEffect(() => {
    const saved = localStorage.getItem("users-table-columns");
    if (saved) {
      try {
        setVisibleColumns(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse column settings", e);
      }
    }
  }, []);

  const handleColumnsChange = (ids: string[]) => {
    setVisibleColumns(ids);
    localStorage.setItem("users-table-columns", JSON.stringify(ids));
  };

  const normalizedQuery = useMemo(() => query.trim().toLowerCase(), [query]);

  return (
    <div className="h-full p-3 bg-transparent overflow-hidden">
      <div className="h-full grid grid-cols-12 grid-rows-[auto_1fr] gap-6 max-w-[1920px] mx-auto">

        {/* Header & Controls Area */}
        <div className="col-span-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-1"
            >
              <h1 className="text-3xl font-bold text-foreground tracking-tight">Пользователи</h1>
              <p className="text-sm text-muted-foreground max-w-[480px]">
                Управление учетными записями и доступами сотрудников.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="w-[320px]"
            >
              <Input
                placeholder="Поиск..."
                clearable
                size="l"
                view="normal"
                value={query}
                onUpdate={setQuery}
                leadingIcon={Magnifier}
                className="w-full"
              />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="flex items-center gap-3"
          >
            <Select
              value={statusFilter[0]}
              onChange={(val) => setStatusFilter([val])}
              size="l"
              options={[{ value: "all", label: "Все" }, { value: "active", label: "Активные" }, { value: "blocked", label: "Заблокированные" }]}
              className="w-[160px]"
            />

            <Button view="flat" size="l" onClick={() => setReloadToken(x => x + 1)} title="Обновить">
              <Icon data={ArrowRotateRight} size={18} />
            </Button>

            <Button view="action" size="l" onClick={() => setCreateOpen(true)} className="px-6 font-medium">
              <Icon data={Plus} className="mr-2" />
              Новый сотрудник
            </Button>
          </motion.div>
        </div>

        {/* Main Table Area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="col-span-12 rounded-2xl overflow-hidden flex flex-col min-h-0"
        >
          <UsersTable
            query={normalizedQuery}
            statusFilter={statusFilter[0]}
            reloadToken={reloadToken}
            onOpenUser={(u) => openUser(u)}
            onCreateUser={() => setCreateOpen(true)}
            onTotalChange={setTotalCount}
            visibleColumns={visibleColumns}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </motion.div>
      </div>

      {/* Modals */}
      <CreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(user) => {
          openUser(user);
          setReloadToken((x) => x + 1);
          setCreateOpen(false);
        }}
      />

      <TableSettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        allColumns={ALL_COLUMNS_CONFIG}
        visibleIds={visibleColumns}
        onChange={handleColumnsChange}
      />

      <UserDetailsDrawer />
    </div>
  );
}

