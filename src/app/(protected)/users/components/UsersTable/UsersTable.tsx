"use client";

import React from "react";
import type { UserListItem } from "./types";
import { useUsersTable } from "./useUsersTable";
import { UsersDataGrid } from "./UsersDataGrid";
import { getTanStackColumns } from "./columns-tanstack";
import type { SortingState } from "@tanstack/react-table";

export function UsersTable({
  query,
  statusFilter,
  reloadToken,
  onOpenUser,
  onCreateUser,
  onTotalChange,
  visibleColumns,
  onOpenSettings,
}: {
  query: string;
  statusFilter: string;
  reloadToken: number;
  onOpenUser: (user: UserListItem) => void;
  onCreateUser: () => void;
  onTotalChange?: (total: number) => void;
  visibleColumns?: string[];
  onOpenSettings?: () => void;
}) {
  const {
    data,
    total,
    isLoading,
    error,
    selectedIds,
    setSelectedIds,
    sortState,
    setSortState,
    page,
    setPage,
    pageSize,
    setPageSize,
  } = useUsersTable(query, statusFilter, reloadToken);

  React.useEffect(() => {
    onTotalChange?.(total);
  }, [total, onTotalChange]);

  // Map Gravity Sort to TanStack Sort
  const sorting: SortingState = React.useMemo(() => {
    const s = sortState[0];
    if (!s) return [];
    return [{ id: s.column, desc: s.order === "desc" }];
  }, [sortState]);

  const handleSortingChange = (updater: SortingState) => {
    // Updater can be function or value, simpler to handle value if we control it
    // But TanStack usually passes the new array.
    // We only support single sort
    const newSort = updater[0];
    if (!newSort) {
      setSortState([]);
    } else {
      setSortState([{ column: newSort.id, order: newSort.desc ? "desc" : "asc" }]);
    }
  };

  const columns = React.useMemo(() => {
    const all = getTanStackColumns(onOpenSettings);
    if (!visibleColumns) return all;
    return all.filter(c => visibleColumns.includes(c.id as string));
  }, [visibleColumns, onOpenSettings]);

  return (
    <UsersDataGrid
      data={data}
      columns={columns}
      isLoading={isLoading}
      total={total}
      error={error}
      page={page}
      pageSize={pageSize}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      sorting={sorting}
      onSortingChange={(newSort) => {
        // TanStack passes the array directly in onChange if not function
        // We need to type cast or wrap
        handleSortingChange(newSort);
      }}
      selectedIds={selectedIds}
      onSelectionChange={setSelectedIds}
      getRowId={(row) => row.userId}
      onRowClick={onOpenUser}
      onCreate={onCreateUser}
    />
  );
}
