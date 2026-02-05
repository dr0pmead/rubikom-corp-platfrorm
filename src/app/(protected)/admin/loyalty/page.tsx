"use client";

import { useRouter } from "next/navigation";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { useTranslation } from "@/components/providers/i18n-provider";

export default function LoyaltyRulesPage() {
  const router = useRouter();
  const { text } = useTranslation("loyalty");

  return (
    <AccessGate capability={[Permissions.LOYALTY_GRAPH_RULES_READ]}>
      <PageShell
        title={text("loyalty", "title")}
        variant="transparent"
      >
        <div className="grid gap-4">
          {/* Tenure Level Update Card */}
          <div className="rounded-xl border border-border/40 bg-card/60 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <div className="text-[14px] font-semibold text-foreground">
                  {text("loyalty", "system_tenure_title")}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  {text("loyalty", "system_tenure_desc")}
                </div>
              </div>
              <Button onClick={() => router.push("/admin/loyalty/system-tenure")}>
                {text("common", "open")}
              </Button>
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              {text("loyalty", "system_tenure_hint")}
            </div>
          </div>

          {/* Motivational Tier Update Card */}
          <div className="rounded-xl border border-border/40 bg-card/60 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <div className="text-[14px] font-semibold text-foreground">
                  {text("loyalty", "system_motivational_title")}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  {text("loyalty", "system_motivational_desc")}
                </div>
              </div>
              <Button onClick={() => router.push("/admin/loyalty/system-motivational")}>
                {text("common", "open")}
              </Button>
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              {text("loyalty", "system_motivational_hint")}
            </div>
          </div>
        </div>
      </PageShell>
    </AccessGate>
  );
}
