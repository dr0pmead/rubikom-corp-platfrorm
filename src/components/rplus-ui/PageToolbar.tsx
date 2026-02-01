"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageToolbarProps {
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function PageToolbar({ left, right, className }: PageToolbarProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <div className="flex flex-wrap items-center gap-3">{left}</div>
      <div className="flex items-center gap-3">{right}</div>
    </div>
  );
}
