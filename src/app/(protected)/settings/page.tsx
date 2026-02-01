"use client";

import { AccessGate } from "@/components/auth/AccessGate";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { Permissions } from "@/lib/access/permissions";
import { useAdvancedModeAccess } from "@/lib/meta/advanced";

export default function SettingsPage() {
  const { globalFlag, setGlobalFlag, roleAllowed } = useAdvancedModeAccess({ allowAdvanced: true });

  return (
    <AccessGate capability={[Permissions.META_LISTS_READ]}>
      <PageDetail
        title="User Settings"
        breadcrumbs={[{ text: "Settings", current: true }]}
        variant="transparent"
      >
        <div className="flex flex-col gap-6 max-w-[560px]">
          <div className="text-[13px] text-muted-foreground">
            Advanced mode controls access to system and JSON field templates in meta editors.
          </div>
          <SwitchCard
            label="Advanced mode"
            checked={globalFlag}
            onCheckedChange={setGlobalFlag}
            className={!roleAllowed ? "opacity-60 pointer-events-none" : ""}
          />
        </div>
      </PageDetail>
    </AccessGate>
  );
}
