"use client";

import { cn } from "@/lib/utils";
import type { RegistryColumn } from "./types";

interface RegistryHeaderRowProps {
  columns: RegistryColumn[];
  className?: string;
}

export function RegistryHeaderRow({ columns, className }: RegistryHeaderRowProps) {
  const template = columns.map((col) => col.width ?? "1fr").join(" ");

  return (
    <div
      className={cn(
        "grid items-center gap-3 px-8 h-12 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground border-b border-border/40",
        className
      )}
      style={{ gridTemplateColumns: template }}
    >
      {columns.map((col) => (
        <div key={col.id} className={cn(col.align === "right" && "text-right")}
        >
          {col.label}
        </div>
      ))}
    </div>
  );
}
