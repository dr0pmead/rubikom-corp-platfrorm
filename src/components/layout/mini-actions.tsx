"use client";

import { Icon } from "@gravity-ui/uikit";

export interface MiniAction {
  id: string;
  icon: any;
  label: string;
  onClick?: () => void;
}

interface GeneralMiniActionsProps {
  actions: MiniAction[];
}

export function GeneralMiniActions({ actions }: GeneralMiniActionsProps) {
  return (
    <div className="flex flex-col items-center gap-2 p-2">
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          onClick={action.onClick}
          className="h-9 w-9 rounded-[12px] bg-surface text-foreground/70 hover:bg-surface-hover transition-colors"
          title={action.label}
        >
          <Icon data={action.icon} size={16} className="text-foreground/70" />
        </button>
      ))}
    </div>
  );
}
