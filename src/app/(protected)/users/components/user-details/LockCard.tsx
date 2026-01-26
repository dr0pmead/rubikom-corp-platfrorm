"use client";

import React from "react";

export function LockCard({
  title = "Доступ закрыт",
  children,
}: {
  title?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-[18px] border border-border/60 bg-surface px-5 py-6">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 h-9 w-9 rounded-[14px] border border-border/60 bg-background flex items-center justify-center text-[18px]">
          🔒
        </div>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold">{title}</div>
          {children ? <div className="mt-1 text-[13px] text-foreground/60">{children}</div> : null}
        </div>
      </div>
    </div>
  );
}
