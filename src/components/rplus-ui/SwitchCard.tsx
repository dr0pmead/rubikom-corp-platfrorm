"use client";

import { Switch } from "@gravity-ui/uikit";
import { cn } from "@/lib/utils";

export interface SwitchCardProps {
    label?: string;
    title?: string;
    description?: string;
    checked: boolean;
    onCheckedChange?: (checked: boolean) => void;
    onUpdate?: (checked: boolean) => void;
    className?: string;
    size?: "s" | "m" | "l";
}

export function SwitchCard({ label, title, description, checked, onCheckedChange, onUpdate, className }: SwitchCardProps) {
    const handleChange = (v: boolean) => {
        onCheckedChange?.(v);
        onUpdate?.(v);
    };
    const displayLabel = label || title;

    return (
        <div
            onClick={() => handleChange(!checked)}
            className={cn(
                "group flex items-center gap-3 rounded-[8px] px-3 transition-all cursor-pointer select-none",
                description ? "py-2.5" : "h-[36px]",
                "bg-[var(--rplus-input-bg-base)]",
                "hover:bg-[var(--rplus-input-bg-hover)]",
                "text-[var(--rplus-input-text)]",
                className
            )}
        >
            <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
                <Switch
                    className="commercial-switch"
                    checked={checked}
                    onUpdate={handleChange}
                />
            </div>
            <div className="flex flex-col gap-0.5">
                {displayLabel && (
                    <span className="text-[13px] font-medium transition-colors">
                        {displayLabel}
                    </span>
                )}
                {description && (
                    <span className="text-[12px] text-foreground-muted">
                        {description}
                    </span>
                )}
            </div>
        </div>
    );
}

