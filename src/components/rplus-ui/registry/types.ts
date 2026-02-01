export type RegistryCell =
  | {
    type: "title";
    title: string;
    description?: string;
  }
  | {
    type: "text";
    text: string;
    tone?: "default" | "muted";
    align?: "left" | "right";
  }
  | {
    type: "switch";
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    align?: "left" | "right";
  }
  | {
    type: "secret";
    value: string;
    align?: "left" | "right";
  }
  | {
    type: "badge";
    text: string;
    tone?: "default" | "success" | "warning" | "danger" | "info" | "neutral";
    align?: "left" | "right";
  }
  | {
    type: "badge-list";
    badges: { text: string; tone?: "default" | "success" | "warning" | "danger" | "info" | "neutral" }[];
    align?: "left" | "right";
  }
  | {
    type: "custom";
    content: React.ReactNode;
    align?: "left" | "right" | "center";
  };

export interface RegistryColumn {
  id: string;
  label: string;
  width?: string;
  align?: "left" | "center" | "right"; // Added center
}

export interface RegistryRowModel {
  id: string;
  cells: RegistryCell[];
  actions?: EntityActionsProps;
  onOpen?: () => void;
}

export interface EntityActionItem {
  label: string;
  icon?: any; // Using any for flexibility with Gravity Icons
  onClick: () => void;
  tone?: "default" | "danger";
  showOn?: "always" | "hover";
}

export interface EntityActionsProps {
  primary?: EntityActionItem; // Made optional
  secondary?: EntityActionItem[];
}
