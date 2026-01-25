import React from "react";
import Image from "next/image";
import {
  Button,
  Icon,
  Pagination,
  Table,
  type TableActionConfig,
  type TableProps,
  withTableActions,
  withTableSelection,
  withTableSorting,
  type TableSortState,
  type WithTableActionsProps,
  type WithTableSelectionProps,
} from "@gravity-ui/uikit";
import { Pencil, Xmark } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import { getUserColumns } from "./columns";
import type { UserListItem } from "./types";
import { useUsersTable } from "./useUsersTable";
import { Loader } from "@/components/ui/loader";

const BaseTable = Table as unknown as React.ComponentType<TableProps<UserListItem>>;
const TableWithActions = withTableActions<UserListItem>(BaseTable);
const TableWithSelection = withTableSelection<UserListItem>(TableWithActions);
const UsersUiTable = withTableSorting<
  UserListItem,
  WithTableSelectionProps<UserListItem> & WithTableActionsProps<UserListItem>
>(TableWithSelection);

export function UsersTable({
  query,
  statusFilter,
  reloadToken,
  onOpenUser,
  onCreateUser,
  onTotalChange,
}: {
  query: string;
  statusFilter: string;
  reloadToken: number;
  onOpenUser: (user: UserListItem) => void;
  onCreateUser: () => void;
  onTotalChange?: (total: number) => void;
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

  const columns = React.useMemo(() => getUserColumns(), []);

  const getRowActions = React.useCallback(
    (item: UserListItem): TableActionConfig<UserListItem>[] => [
      {
        text: "Открыть карточку",
        icon: <Icon data={Pencil} size={16} />,
        handler: () => onOpenUser(item),
      },
    ],
    [onOpenUser],
  );

  return (
    <div className="flex flex-col gap-4 relative min-h-0">
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="sticky top-0 z-10 rounded-[18px] px-4 py-3 flex items-center justify-between border border-border bg-card"
          >
            <div className="text-[13px] text-foreground/80">
              Выбрано: <span className="font-semibold">{selectedIds.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button view="outlined" size="m" onClick={() => setSelectedIds([])}>
                <Icon data={Xmark} />
                Сбросить
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className="bg-surface rounded-[24px] overflow-hidden flex flex-col border border-border/40 min-h-0"
        style={{ boxShadow: "0 4px 16px 0 rgb(0 0 0 / 0.04)" }}
      >
        {error && (
          <div className="px-6 py-4 text-[13px] text-[var(--ui-color-accent-main-alert)] border-b border-border/50">{error}</div>
        )}

        <div className="min-h-[420px] flex-1 flex flex-col relative">
          {!isLoading && data.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 h-full min-h-[300px]">
              <div className="relative w-[180px] h-[180px] flex items-center justify-center">
                <Image
                  src="/images/no-data_light.svg"
                  alt="Ничего не найдено"
                  width={180}
                  height={180}
                  className="dark:hidden object-contain"
                  priority
                />
                <Image
                  src="/images/no-data_dark.svg"
                  alt="Ничего не найдено"
                  width={180}
                  height={180}
                  className="hidden dark:block object-contain"
                  priority
                />
              </div>
              <p className="mt-2 text-[13px] text-foreground/50 font-medium text-center">Список пуст или ничего не найдено</p>
              <p className="mt-1 text-[12px] text-foreground/40 text-center max-w-[420px]">
                Проверьте фильтры или создайте сотрудника. Поиск работает по ФИО, логину, email и ID.
              </p>
              <Button view="action" size="l" className="mt-4 px-6" onClick={onCreateUser}>
                Создать сотрудника
              </Button>
            </div>
          ) : (
            <UsersUiTable
              data={data}
              columns={columns}
              verticalAlign="middle"
              edgePadding={true}
              getRowId={(item) => item.userId}
              sortState={sortState as TableSortState}
              onSortStateChange={setSortState}
              disableDataSorting={true}
              selectedIds={selectedIds}
              onSelectionChange={setSelectedIds}
              getRowActions={getRowActions}
              getRowClassNames={() => ["cursor-pointer", "hover:bg-surface-hover/50", "transition-colors", "h-[72px]"]}
              onRowClick={(item) => onOpenUser(item)}
              className="w-full"
            />
          )}

          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-[1px]">
              <Loader size="lg" />
            </div>
          ) : null}
        </div>

        <div className="px-6 py-4 border-t border-border/50 flex justify-between items-center bg-surface">
          <div className="text-xs text-foreground/50 font-medium">
            Показано: {data.length} из {total}
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onUpdate={(newPage, newPageSize) => {
              setPage(newPage);
              setPageSize(newPageSize);
            }}
            showInput={false}
            compact={false}
          />
        </div>
      </div>
    </div>
  );
}

