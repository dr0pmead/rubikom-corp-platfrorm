"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type RPlusToastType = "success" | "error" | "warning" | "info" | "default" | "loading";

export interface RPlusToastProps {
  id: string | number;
  type?: RPlusToastType;
  title: string;
  description?: string;
  durationMs?: number;
  state?: "visible" | "exiting";
  action?: { label: string; onClick: () => void };
  cancel?: { label: string; onClick: () => void };
  onClose: () => void;
}

const ICONS: Record<RPlusToastType, ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 text-foreground/70" />,
  error: <XCircle className="h-4 w-4 text-foreground/70" />,
  warning: <AlertTriangle className="h-4 w-4 text-foreground/70" />,
  info: <Info className="h-4 w-4 text-foreground/70" />,
  default: <Info className="h-4 w-4 text-foreground/70" />,
  loading: <Loader2 className="h-4 w-4 animate-spin text-foreground/70" />,
};

const TYPE_STYLES: Record<
  RPlusToastType,
  { tone: string; border: string; icon: string; description: string; action: string; progress: string }
> = {
  success: {
    tone: "bg-success/12",
    border: "border-success/30",
    icon: "bg-[var(--rplus-input-bg-hover)]",
    description: "text-foreground-muted",
    action: "text-success",
    progress: "bg-success/70",
  },
  error: {
    tone: "bg-destructive/12",
    border: "border-destructive/30",
    icon: "bg-[var(--rplus-input-bg-hover)]",
    description: "text-foreground-muted",
    action: "text-destructive",
    progress: "bg-destructive/70",
  },
  warning: {
    tone: "bg-warning/12",
    border: "border-warning/30",
    icon: "bg-[var(--rplus-input-bg-hover)]",
    description: "text-foreground-muted",
    action: "text-warning",
    progress: "bg-warning/70",
  },
  info: {
    tone: "bg-info/12",
    border: "border-info/30",
    icon: "bg-[var(--rplus-input-bg-hover)]",
    description: "text-foreground-muted",
    action: "text-info",
    progress: "bg-info/70",
  },
  default: {
    tone: "bg-foreground/6",
    border: "border-border/60",
    icon: "bg-[var(--rplus-input-bg-hover)]",
    description: "text-foreground-muted",
    action: "text-foreground-muted",
    progress: "bg-foreground/30",
  },
  loading: {
    tone: "bg-info/12",
    border: "border-info/30",
    icon: "bg-[var(--rplus-input-bg-hover)]",
    description: "text-foreground-muted",
    action: "text-info",
    progress: "bg-info/70",
  },
};

export function RPlusToast({
  type = "default",
  title,
  description,
  durationMs,
  state = "visible",
  action,
  cancel,
  onClose,
}: RPlusToastProps) {
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const progressTweenRef = useRef<gsap.core.Tween | null>(null);

  const style = TYPE_STYLES[type];

  useEffect(() => {
    const bar = progressRef.current;
    if (!bar) return;

    progressTweenRef.current?.kill();
    progressTweenRef.current = null;

    if (state === "exiting") {
      gsap.set(bar, { scaleX: 0, xPercent: 0, opacity: 0 });
      return;
    }

    if (type === "loading") {
      gsap.set(bar, { scaleX: 0.35, xPercent: -60, opacity: 0.7 });
      progressTweenRef.current = gsap.to(bar, {
        xPercent: 120,
        duration: 1.1,
        repeat: -1,
        ease: "power1.inOut",
      });
      return () => {
        progressTweenRef.current?.kill();
      };
    }

    if (!durationMs || durationMs <= 0) {
      gsap.set(bar, { scaleX: 0, xPercent: 0, opacity: 0 });
      return;
    }

    gsap.set(bar, { scaleX: 1, xPercent: 0, opacity: 0.9 });
    progressTweenRef.current = gsap.to(bar, {
      scaleX: 0,
      duration: durationMs / 1000,
      ease: "linear",
      transformOrigin: "0% 50%",
    });

    return () => {
      progressTweenRef.current?.kill();
    };
  }, [durationMs, type, state]);

  return (
    <div
      className={cn(
        "relative flex min-h-[44px] w-[380px] max-w-[92vw] items-center gap-3 rounded-[8px] border",
        "bg-[var(--rplus-input-bg-base)] px-4 py-2.5 pb-4 shadow-[0_6px_18px_rgba(15,23,42,0.12)]",
        "overflow-hidden will-change-transform",
        style.border,
      )}
      data-type={type}
    >
      <span className={cn("pointer-events-none absolute inset-0 opacity-90", style.tone)} />

      <div
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-[6px]",
          "shadow-[0_2px_6px_rgba(15,23,42,0.12)]",
          style.icon,
        )}
      >
        {ICONS[type]}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="truncate text-[13px] font-semibold text-[var(--rplus-input-text)]">{title}</div>
        {description ? (
          <div className={cn("line-clamp-1 text-xs leading-[1.35]", style.description)}>{description}</div>
        ) : null}

        {(action || cancel) && (
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {action && (
              <button
                type="button"
                className={cn(
                  "text-[10px] font-semibold uppercase tracking-[0.12em]",
                  "transition-colors hover:text-foreground",
                  style.action,
                )}
                onClick={action.onClick}
              >
                {action.label}
              </button>
            )}
            {cancel && (
              <button
                type="button"
                className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-muted hover:text-foreground"
                onClick={cancel.onClick}
              >
                {cancel.label}
              </button>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-border/70 bg-[var(--rplus-input-bg-base)] text-foreground-muted hover:bg-[var(--rplus-input-bg-hover)] hover:text-foreground"
        onClick={onClose}
        aria-label="Close"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="pointer-events-none absolute bottom-2 left-5 right-5 h-[2px] overflow-hidden rounded-[2px] bg-border/40">
        <span
          ref={progressRef}
          className={cn("block h-full origin-left rounded-[2px]", style.progress)}
        />
      </div>
    </div>
  );
}
