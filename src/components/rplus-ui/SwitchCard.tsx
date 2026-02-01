"use client";

import { Switch } from "@gravity-ui/uikit";
import { cn } from "@/lib/utils";

interface SwitchCardProps {
    label: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    className?: string;
    size?: "s" | "m" | "l";
}

export function SwitchCard({ label, checked, onCheckedChange, className }: SwitchCardProps) {
    return (
        <div
            onClick={() => onCheckedChange(!checked)}
            className={cn(
                "group flex items-center gap-2 rounded-[8px] px-3 h-[36px] transition-all cursor-pointer select-none",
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
                    onUpdate={onCheckedChange}
                />
            </div>
            <span className="text-[13px] font-medium transition-colors">
                {label}
            </span>
        </div>
    );
}
