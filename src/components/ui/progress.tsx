"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ProgressProps {
    value?: number;
    max?: number;
    showLabel?: boolean;
    size?: "sm" | "md" | "lg";
    variant?: "default" | "success" | "warning" | "error";
    className?: string;
}

const sizeConfig = {
    xs: "h-[var(--ui-progress-size-xs, 4px)]",
    sm: "h-[var(--ui-progress-size-sm, 6px)]",
    md: "h-[var(--ui-progress-size-md, 8px)]",
    lg: "h-[var(--ui-progress-size-lg, 12px)]",
};

const variantConfig = {
    default: "bg-[var(--ui-color-accent-main-primary)]",
    success: "bg-[var(--ui-color-accent-main-success)]",
    warning: "bg-[var(--ui-color-accent-main-warning)]",
    error: "bg-[var(--ui-color-accent-main-alert)]",
};

export function Progress({
    value = 0,
    max = 100,
    showLabel = false,
    size = "md",
    variant = "default",
    className,
}: ProgressProps) {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    return (
        <div className={cn("w-full space-y-2", className)}>
            {showLabel && (
                <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Прогресс</span>
                    <span className="font-medium">{Math.round(percentage)}%</span>
                </div>
            )}
            <div
                className={cn(
                    "relative w-full overflow-hidden rounded-full bg-surface",
                    sizeConfig[size]
                )}
            >
                <motion.div
                    className={cn(
                        "h-full rounded-full",
                        variantConfig[variant]
                    )}
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{
                        duration: 0.5,
                        ease: "easeOut",
                    }}
                />
            </div>
        </div>
    );
}
