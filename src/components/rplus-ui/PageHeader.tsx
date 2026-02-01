"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("flex items-start justify-between gap-6", className)}>
      <div className="space-y-2">
        {eyebrow ? (
          <div className="text-[11px] uppercase tracking-[0.2em] text-foreground/40">{eyebrow}</div>
        ) : null}
        <div className="text-[20px] font-semibold text-foreground">{title}</div>
        {description ? <div className="text-[13px] text-foreground/55">{description}</div> : null}
      </div>
      {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
    </div>
  );
}
