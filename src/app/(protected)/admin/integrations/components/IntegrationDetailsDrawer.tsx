"use client";

import { RightDrawer } from "@/components/fields/RightDrawer";
import type { IntegrationItem } from "../models/integration.types";
import { IntegrationDetailsPanel, IntegrationDraft } from "./IntegrationDetailsPanel";

interface IntegrationDetailsDrawerProps {
  open: boolean;
  integration: IntegrationItem | null;
  onClose: () => void;
}

export function IntegrationDetailsDrawer({ open, integration, onClose }: IntegrationDetailsDrawerProps) {
  const draft: IntegrationDraft | null = integration
    ? {
        name: integration.title,
        description: integration.description ?? "",
        accessLevel: integration.accessLevel ?? "limited",
        isDiscountPartner: Boolean(integration.isDiscountPartner),
        discountPartner: integration.discountPartner ?? null,
        profileFields: integration.profileFields ?? [],
        metadata: integration.metadata ?? {},
      }
    : null;

  return (
    <RightDrawer
      open={open}
      onClose={onClose}
      title={integration?.title ?? "Интеграция"}
      subtitle="Интеграция"
    >
      {draft && <IntegrationDetailsPanel draft={draft} onUpdate={() => {}} />}
    </RightDrawer>
  );
}
