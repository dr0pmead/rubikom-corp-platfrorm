"use client";

import React, { useEffect, useRef, useState } from "react";
import type { UserListItem } from "../UsersTable/types";
import { getLoyaltyProfile, type LoyaltyProfileResponse } from "@/lib/loyalty/api";
import { Button, Icon } from "@gravity-ui/uikit";
import { ArrowRotateRight } from "@gravity-ui/icons";
import { useTranslation } from "@/components/providers/i18n-provider";

export function UserLoyaltyTab({
  open,
  active,
  user,
}: {
  open: boolean;
  active: boolean;
  user: UserListItem | null;
}) {
  const abortRef = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<LoyaltyProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { text } = useTranslation();

  async function loadProfile(signal?: AbortSignal) {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getLoyaltyProfile(user.userId, signal);
      if (signal?.aborted) return;
      setProfile(res);
    } catch (e) {
      if (signal?.aborted) return;
      setError(e instanceof Error ? e.message : text("loyalty", "user_profile_error"));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    if (!open || !active || !user) return;
    abortRef.current?.abort("New Request");
    const controller = new AbortController();
    abortRef.current = controller;
    void loadProfile(controller.signal);
    return () => controller.abort("Unmounted");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, user?.userId]);

  if (!user) return null;

  return (
    <div className="h-full flex flex-col">
      <div className="flex-none px-6 py-5 border-b border-border/40 flex items-center justify-between bg-background">
        <div>
          <h3 className="text-lg font-bold tracking-tight text-foreground">
            {text("loyalty", "user_profile_title")}
          </h3>
          <p className="text-[13px] text-muted-foreground mt-1">
            {text("loyalty", "user_profile_desc")}
          </p>
        </div>
        <Button
          view="flat"
          size="l"
          onClick={() => void loadProfile()}
          className="text-muted-foreground hover:text-foreground"
          title={text("loyalty", "user_profile_refresh")}
        >
          <Icon data={ArrowRotateRight} size={18} />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
        {loading && <div className="text-sm text-muted-foreground">{text("common", "loading")}</div>}
        {error && <div className="text-sm text-red-500">{error}</div>}
        {!loading && !error && !profile && (
          <div className="text-sm text-muted-foreground">{text("loyalty", "user_profile_empty")}</div>
        )}
        {!loading && !error && profile && (
          <div className="grid gap-4 max-w-3xl">
            <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
              <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_points")}</div>
              <div className="text-2xl font-semibold mt-2">{profile.pointsBalance}</div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
                <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_level")}</div>
                <div className="text-lg font-medium mt-2">
                  {profile.level || text("loyalty", "user_profile_level_empty")}
                </div>
                {profile.levelId && (
                  <div className="text-xs text-muted-foreground mt-1">{profile.levelId}</div>
                )}
              </div>
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
                <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_tags")}</div>
                <div className="text-sm mt-2">
                  {profile.tags?.length ? profile.tags.join(", ") : text("loyalty", "user_profile_tags_empty")}
                </div>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
                <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_discount")}</div>
                <div className="text-lg font-medium mt-2">{profile.discount ?? 0}</div>
              </div>
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
                <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_motivation")}</div>
                <div className="text-lg font-medium mt-2">{profile.motivationDiscount ?? 0}</div>
              </div>
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
                <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_total_discount")}</div>
                <div className="text-lg font-medium mt-2">{profile.totalDiscount ?? 0}</div>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
                <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_created")}</div>
                <div className="text-sm mt-2">{profile.createdAt || "-"}</div>
              </div>
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-5">
                <div className="text-xs text-muted-foreground">{text("loyalty", "user_profile_updated")}</div>
                <div className="text-sm mt-2">{profile.updatedAt || "-"}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
