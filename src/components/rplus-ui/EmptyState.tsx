"use client";

import type { ReactNode } from "react";
import { Icon } from "@gravity-ui/uikit";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: any;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-2 text-center p-6">
      {icon && <div className="mb-2 text-muted-foreground/50"><Icon data={icon} size={48} /></div>}
      <div className="text-[13px] font-semibold text-foreground">{title}</div>
      {description ? <div className="text-[12px] text-foreground/50">{description}</div> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
