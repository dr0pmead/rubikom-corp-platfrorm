"use client";

import type { ReactNode } from "react";
import type { RegistryColumn, RegistryRowModel } from "./types";
import { RegistryHeaderRow } from "./RegistryHeaderRow";
import { RegistryRow } from "./RegistryRow";

import { cn } from "@/lib/utils";

interface RegistryTableProps {
  columns: RegistryColumn[];
  rows: RegistryRowModel[];
  emptyState?: ReactNode;
  className?: string;
}

export function RegistryTable({ columns, rows, emptyState, className }: RegistryTableProps) {
  return (
    <div className={cn("rounded-lg border border-border bg-card overflow-hidden flex flex-col", className)}>
      <div className="flex-none bg-muted/30 border-b border-border">
        <RegistryHeaderRow columns={columns} />
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {rows.length === 0 ? emptyState : rows.map((row, i) => <RegistryRow key={row.id} index={i} columns={columns} row={row} />)}
      </div>
    </div>
  );
}
