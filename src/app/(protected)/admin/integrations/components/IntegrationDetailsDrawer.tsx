"use client";

import { RightDrawer } from "@/components/fields/RightDrawer";
import type { IntegrationItem } from "../models/integration.types";
import { IntegrationDetailsPanel } from "./IntegrationDetailsPanel";

interface IntegrationDetailsDrawerProps {
  open: boolean;
  integration: IntegrationItem | null;
  onClose: () => void;
}

export function IntegrationDetailsDrawer({ open, integration, onClose }: IntegrationDetailsDrawerProps) {
  return (
    <RightDrawer
      open={open}
      onClose={onClose}
      title={integration?.title ?? "Интеграция"}
      subtitle="Интеграция"
    >
      <IntegrationDetailsPanel active={open} integration={integration} />
    </RightDrawer>
  );
}
