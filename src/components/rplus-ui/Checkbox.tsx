"use client";

import React from "react";
import { Checkbox as GravityCheckbox, CheckboxProps as GravityCheckboxProps } from "@gravity-ui/uikit";
import { cn } from "@/lib/utils";

export interface CheckboxProps extends Omit<GravityCheckboxProps, "className"> {
    className?: string; // allow className string
    label?: string;
    description?: string;
    // We map 'checked' from Gravity to standard boolean if needed, but Gravity uses 'checked' too.
    // We map 'onUpdate' (Gravity) which gives (checked: boolean) => void.
}

export function Checkbox({
    className,
    label,
    description,
    ...props
}: CheckboxProps) {

    // RPlus styling constants to match Input/Select
    // Note: Gravity Checkbox is hard to style deeply without CSS modules or global overrides.
    // But we can wrap it and apply standard spacing/typography.
    // For the actual box style, we might rely on Gravity's theme or basic overrides if possible.
    // If the user wants "EXCLUSIVELY OUR STYLE", they imply the roundedness/colors of Input/Select.
    // Gravity Checkbox is usually square-ish. RPlus Input is rounded-[8px].
    // We might need a custom visual if Gravity's is too rigid, but User asked to "use gravity".
    // We will assume "use gravity logic/base" but try to fit it in.

    const content = (
        <GravityCheckbox
            {...props}
            // Gravity Checkbox passes className to the root label wrapper
            className={cn(
                // We can try to override visual classes here if we have global CSS for it,
                // or just trust the wrapper for positioning.
                // For now, let's ensure the text is consistent.
                "group",
                className
            )}
        >
            {/* Gravity Checkbox children are the label text */}
            {(label || props.children) && (
                <span className="text-[13px] font-medium text-foreground select-none">
                    {label || props.children}
                </span>
            )}
        </GravityCheckbox>
    );

    if (!description) return content;

    return (
        <div className="flex flex-col gap-1.5">
            {content}
            {description && (
                <p className="text-[12px] text-muted-foreground ml-[28px]">{description}</p>
            )}
        </div>
    );
}
