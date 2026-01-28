"use client";

import React from "react";
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getFilteredRowModel,
    flexRender,
    ColumnDef,
    SortingState,
    ColumnResizeMode,
} from "@tanstack/react-table";
import { Loader } from "@/components/ui/loader";
import { Icon, Pagination } from "@gravity-ui/uikit";
import { Magnifier, Xmark } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";

interface UsersDataGridProps<TData> {
    data: TData[];
    columns: ColumnDef<TData, any>[];
    isLoading: boolean;
    total: number;
    error?: string | null;

    // Pagination
    page: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;

    // Sorting
    sorting?: SortingState;
    onSortingChange?: (sorting: SortingState) => void;

    // Selection
    selectedIds: string[];
    onSelectionChange: (ids: string[]) => void;
    getRowId: (row: TData) => string;

    // Actions
    onRowClick?: (row: TData) => void;
    onCreate?: () => void;
}

export function UsersDataGrid<TData>({
    data,
    columns,
    isLoading,
    total,
    error,
    page,
    pageSize,
    onPageChange,
    onPageSizeChange,
    sorting,
    onSortingChange,
    selectedIds,
    onSelectionChange,
    getRowId,
    onRowClick,
    onCreate,
}: UsersDataGridProps<TData>) {
    // TanStack Table State
    const [columnResizeMode] = React.useState<ColumnResizeMode>("onChange");

    // Persistence State
    const [columnSizing, setColumnSizing] = React.useState<Record<string, number>>(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = localStorage.getItem("rplus-datagrid-sizing");
                return saved ? JSON.parse(saved) : {};
            } catch (e) { console.error(e); }
        }
        return {};
    });

    // Persist effect
    React.useEffect(() => {
        localStorage.setItem("rplus-datagrid-sizing", JSON.stringify(columnSizing));
    }, [columnSizing]);

    const table = useReactTable({
        data,
        columns,
        defaultColumn: {
            minSize: 60,
            maxSize: 800,
        },
        state: {
            sorting,
            columnSizing,
            rowSelection: Object.fromEntries(selectedIds.map(id => [id, true])),
        },
        columnResizeMode,
        onColumnSizingChange: setColumnSizing,
        enableRowSelection: true,
        multiRemove: false,
        getRowId,
        onSortingChange: (updater) => {
            if (onSortingChange) {
                const newSorting = typeof updater === 'function' ? updater(sorting || []) : updater;
                onSortingChange(newSorting);
            }
        },
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        manualSorting: true, // Server-side sorting
        manualPagination: true,
    });

    return (
        <div className="flex flex-col gap-4 relative min-h-0 w-full h-full">
            <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden bg-surface rounded-2xl border border-border/40 shadow-sm relative w-full">
                {error && (
                    <div className="flex-none px-4 py-3 text-[13px] font-medium text-destructive bg-destructive/10 border-b border-border/40 flex items-center gap-2">
                        <Icon data={Xmark} />
                        {error}
                    </div>
                )}

                <div className="flex-1 min-h-0 flex flex-col relative overflow-auto scrollbar-hide w-full">
                    {/* Table Container - ALLOWS HORIZONTAL SCROLL */}
                    <div className="w-full min-w-full table-fixed">
                        <table className="w-full text-left border-collapse" style={{ width: table.getTotalSize() }}>
                            <thead className="sticky top-0 z-20 bg-surface shadow-sm">
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <tr key={headerGroup.id} className="border-b border-border/60">
                                        {headerGroup.headers.map((header) => (
                                            <th
                                                key={header.id}
                                                className="relative px-3 py-3 text-[13px] font-medium text-muted-foreground select-none group"
                                                style={{ width: header.getSize() }}
                                            >
                                                <div className="flex items-center gap-2 h-full">
                                                    {header.isPlaceholder
                                                        ? null
                                                        : flexRender(
                                                            header.column.columnDef.header,
                                                            header.getContext()
                                                        )}
                                                </div>

                                                {/* Resize Handle */}
                                                <div
                                                    onMouseDown={header.getResizeHandler()}
                                                    onTouchStart={header.getResizeHandler()}
                                                    className={`absolute right-0 top-0 bottom-0 w-4 cursor-col-resize flex justify-center z-30 touch-none
                                    ${header.column.getIsResizing() ? "isResizing" : ""}
                                `}
                                                    style={{ transform: "translateX(50%)" }}
                                                >
                                                    <div className={`w-[1px] h-3/4 my-auto bg-border group-hover:bg-primary transition-colors ${header.column.getIsResizing() ? "bg-primary w-[2px]" : ""}`} />
                                                </div>
                                            </th>
                                        ))}
                                    </tr>
                                ))}
                            </thead>
                            <tbody className="bg-surface">
                                {table.getRowModel().rows.map((row) => (
                                    <tr
                                        key={row.id}
                                        className={`
                            border-b border-border/40 last:border-0 transition-colors hover:bg-surface-hover group
                            ${selectedIds.includes(row.id) ? "bg-primary/5" : ""}
                        `}
                                        onClick={() => onRowClick?.(row.original)}
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <td
                                                key={cell.id}
                                                className="px-3 py-2.5 text-[13px] text-foreground align-middle whitespace-nowrap overflow-hidden text-ellipsis"
                                                style={{ width: cell.column.getSize() }}
                                            >
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Empty State */}
                    {!isLoading && data.length === 0 && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center pointer-events-none">
                            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                                <Icon data={Magnifier} size={32} className="text-muted-foreground/40" />
                            </div>
                            <p className="text-sm font-semibold text-foreground">Ничего не найдено</p>
                            {onCreate && (
                                <button
                                    className="mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium pointer-events-auto hover:bg-primary/90 transition-colors"
                                    onClick={onCreate}
                                >
                                    Создать
                                </button>
                            )}
                        </div>
                    )}

                    {/* Loading Overlay */}
                    {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-surface/50 backdrop-blur-[1px] z-50">
                            <Loader size="lg" />
                        </div>
                    )}
                </div>

                {/* Footer / Pagination */}
                <div className="flex-none px-4 py-3 border-t border-border/40 flex justify-between items-center bg-surface z-20">
                    <div className="flex items-center gap-4">
                        <div className="text-xs text-muted-foreground font-medium">
                            Показано: {data.length} из {total}
                        </div>
                    </div>
                    <Pagination
                        page={page}
                        pageSize={pageSize}
                        total={total}
                        onUpdate={(p, ps) => {
                            onPageChange(p);
                            onPageSizeChange(ps);
                        }}
                        showInput={false}
                        compact={false}
                    />
                </div>
            </div>
        </div>
    );
}
