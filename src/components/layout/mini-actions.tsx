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
          className="h-10 w-10 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
          title={action.label}
        >
          <Icon data={action.icon} size={18} />
        </button>
      ))}
    </div>
  );
}
