"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { apiJson } from "@/lib/api/http";
import { useTranslation } from "@/components/providers/i18n-provider";

const SYSTEM_TENURE_ID = "system-tenure";
const SYSTEM_MOTIVATIONAL_ID = "system-motivational";

type TenureRunResult = {
  success?: boolean;
  skipped?: boolean;
  totalUsers?: number;
  updatedUsers?: number;
  levelsHash?: string;
  tiersHash?: string;
  error?: string;
};

export default function LoyaltySystemPage() {
  const router = useRouter();
  const params = useParams();
  const { text } = useTranslation("loyalty");

  const ruleId = String(params?.id ?? "");
  const [runningNow, setRunningNow] = useState(false);
  const [lastRun, setLastRun] = useState<TenureRunResult | null>(null);

  const isMotivational = ruleId === SYSTEM_MOTIVATIONAL_ID;
  const isTenure = ruleId === SYSTEM_TENURE_ID;

  useEffect(() => {
    if (!ruleId) return;
    // Redirect unknown IDs to tenure page
    if (!isTenure && !isMotivational) {
      router.replace(`/admin/loyalty/${SYSTEM_TENURE_ID}`);
    }
  }, [ruleId, router, isTenure, isMotivational]);

  const handleRunNow = useCallback(async () => {
    if (runningNow) return;
    setRunningNow(true);
    try {
      const endpoint = isMotivational
        ? "/api/loyalty/system/motivational/run"
        : "/api/loyalty/system/tenure/run";

      const result = await apiJson<TenureRunResult>(endpoint, { method: "POST" });
      setLastRun(result ?? null);

      if (!result?.success) {
        const detail = result?.error;
        toast.error(detail ? `${text("loyalty", "run_now_error")} : ${detail}` : text("loyalty", "run_now_error"));
        return;
      }

      toast.success(text("loyalty", "run_now_success"));
    } catch (err) {
      const message = err instanceof Error ? err.message : text("loyalty", "run_now_error");
      toast.error(message);
    } finally {
      setRunningNow(false);
    }
  }, [runningNow, text, isMotivational]);

  // Determine display values based on type
  const pageTitle = isMotivational
    ? text("loyalty", "system_motivational_title")
    : text("loyalty", "system_tenure_title");

  const pageDesc = isMotivational
    ? text("loyalty", "system_motivational_desc")
    : text("loyalty", "system_tenure_desc");

  const infoText = isMotivational
    ? text("loyalty", "system_motivational_info")
    : text("loyalty", "system_tenure_info");

  const listTitle = isMotivational
    ? text("loyalty", "system_motivational_list_title")
    : text("loyalty", "system_tenure_list_title");

  const listDesc = isMotivational
    ? text("loyalty", "system_motivational_list_desc")
    : text("loyalty", "system_tenure_list_desc");

  const listKeyLabel = isMotivational
    ? text("loyalty", "system_motivational_list_key")
    : text("loyalty", "system_tenure_list_key");

  const listKey = isMotivational ? "motivational_tiers" : "loyalty_levels";
  const listFields = isMotivational ? "name, discount, min_points" : "name, discount, years";
  const baseLabel = isMotivational ? "none" : "base";

  const lastRunLabel = isMotivational
    ? text("loyalty", "system_motivational_last_run")
    : text("loyalty", "system_tenure_last_run");

  const totalUsersLabel = isMotivational
    ? text("loyalty", "system_motivational_total_users")
    : text("loyalty", "system_tenure_total_users");

  const updatedUsersLabel = isMotivational
    ? text("loyalty", "system_motivational_updated_users")
    : text("loyalty", "system_tenure_updated_users");

  const skippedLabel = isMotivational
    ? text("loyalty", "system_motivational_skipped")
    : text("loyalty", "system_tenure_skipped");

  const hashLabel = isMotivational
    ? text("loyalty", "system_motivational_hash")
    : text("loyalty", "system_tenure_hash");

  const displayHash = isMotivational ? lastRun?.tiersHash : lastRun?.levelsHash;

  return (
    <AccessGate capability={[Permissions.LOYALTY_GRAPH_RULES_READ]}>
      <PageShell
        title={pageTitle}
        description={pageDesc}
        onBack={() => router.push("/admin/loyalty")}
        actions={
          <Button variant="outline" onClick={handleRunNow} disabled={runningNow}>
            {text("loyalty", "btn_run_now")}
          </Button>
        }
      >
        <div className="grid gap-6">
          <div className="rounded-xl border border-border/40 bg-card/60 p-6 shadow-sm">
            <div className="text-sm text-muted-foreground">
              {infoText}
            </div>
          </div>

          <div className="rounded-xl border border-border/40 bg-card/60 p-6 shadow-sm">
            <div className="text-[13px] font-semibold text-foreground mb-2">
              {listTitle}
            </div>
            <div className="text-sm text-muted-foreground">
              {listDesc}
            </div>
            <div className="mt-4 grid gap-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{listKeyLabel}</span>
                <span className="font-mono">{listKey}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {isMotivational
                    ? text("loyalty", "system_tenure_list_fields")
                    : text("loyalty", "system_tenure_list_fields")}
                </span>
                <span className="font-mono">{listFields}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {text("loyalty", "system_tenure_list_base")}
                </span>
                <span className="font-mono">{baseLabel}</span>
              </div>
            </div>
          </div>

          {lastRun && (
            <div className="rounded-xl border border-border/40 bg-card/60 p-6 shadow-sm">
              <div className="text-[13px] font-semibold text-foreground mb-3">
                {lastRunLabel}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{totalUsersLabel}</span>
                  <span>{lastRun.totalUsers ?? 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{updatedUsersLabel}</span>
                  <span>{lastRun.updatedUsers ?? 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{skippedLabel}</span>
                  <span>{lastRun.skipped ? text("common", "yes") ?? "Yes" : text("common", "no") ?? "No"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{hashLabel}</span>
                  <span className="font-mono text-xs truncate max-w-[220px]" title={displayHash ?? ""}>
                    {displayHash ?? "-"}
                  </span>
                </div>
              </div>
              {lastRun.error && (
                <div className="mt-3 text-xs text-destructive">{lastRun.error}</div>
              )}
            </div>
          )}
        </div>
      </PageShell>
    </AccessGate>
  );
}