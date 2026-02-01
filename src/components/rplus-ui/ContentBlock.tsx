"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ContentBlockProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ContentBlock({ title, description, actions, children, className }: ContentBlockProps) {
  return (
    <section className={cn("rounded-[16px] border border-border/60 bg-card p-4", className)}>
      {(title || description || actions) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            {title ? <div className="text-[13px] font-semibold text-foreground">{title}</div> : null}
            {description ? <div className="text-[12px] text-foreground/45">{description}</div> : null}
          </div>
          {actions ? <div>{actions}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}
