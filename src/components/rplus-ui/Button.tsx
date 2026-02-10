"use client";

import React, { forwardRef } from "react";
import { Button as GravityButton, type ButtonButtonProps as GravityButtonProps } from "@gravity-ui/uikit";
import { cn } from "@/lib/utils";

/**
 * Standardized Button component for RPlus Admin Panel.
 * Inherits from Gravity UI Button but enforces "Commercial-Grade" defaults:
 * - Default Size: "l" (Large)
 * - Default View: "action" (Primary) or "flat" (Secondary)
 * - Styling: Rounded corners, font weights, and spacing compliant with RPlus UX Canon.
 */
export interface ButtonProps extends GravityButtonProps {
    // Add any custom props here if needed in future
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
    size = "l", // Default to Large for touch-friendly/premium feel
    view = "action", // Default to Primary Action
    className,
    ...props
}, ref) => {
    return (
        <GravityButton
            ref={ref}
            size={size}
            view={view}
            className={cn(
                // Custom overrides if necessary, though Gravity's defaults are good.
                // We might want to enforce specific font-weight or tracking here.
                "font-medium tracking-tight",
                className
            )}
            {...props}
        />
    );
});

Button.displayName = "Button";
