"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Icon } from "@gravity-ui/uikit";
import { ChevronRight } from "@gravity-ui/icons";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Root Components (re-exported as-is)
// ─────────────────────────────────────────────────────────────────────────────

const ContextMenu = DropdownMenuPrimitive.Root;
const ContextMenuTrigger = DropdownMenuPrimitive.Trigger;
const ContextMenuGroup = DropdownMenuPrimitive.Group;
const ContextMenuPortal = DropdownMenuPrimitive.Portal;
const ContextMenuSub = DropdownMenuPrimitive.Sub;
const ContextMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

// ─────────────────────────────────────────────────────────────────────────────
// Design Tokens (Yandex/Apple Commercial Style)
// ─────────────────────────────────────────────────────────────────────────────

const MENU_TOKENS = {
    // Container
    container: "bg-[#1c1c1e] border border-[#3a3a3c] shadow-2xl",
    containerRadius: "rounded-[10px]",
    containerPadding: "p-1.5",

    // Typography
    itemText: "text-[13px] font-medium text-[#fafafa]",
    itemTextMuted: "text-[#71717a]",
    labelText: "text-[11px] font-semibold text-[#71717a] uppercase tracking-wider",
    shortcutText: "text-[11px] text-[#52525b]",

    // Items
    itemHeight: "h-[32px]",
    itemRadius: "rounded-[6px]",
    itemPadding: "px-2.5",
    itemGap: "gap-2.5",
    itemHover: "hover:bg-[#2c2c2e] focus:bg-[#2c2c2e]",

    // Icons
    iconSize: 14,
    iconColor: "text-[#71717a]",

    // Separator
    separator: "bg-[#3a3a3c]/60",

    // Destructive
    destructive: "text-red-400 hover:bg-red-500/10 focus:bg-red-500/10",
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// ContextMenuContent
// ─────────────────────────────────────────────────────────────────────────────

const ContextMenuContent = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 6, ...props }, ref) => (
    <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
            ref={ref}
            sideOffset={sideOffset}
            className={cn(
                "z-50 min-w-[160px] overflow-hidden",
                MENU_TOKENS.container,
                MENU_TOKENS.containerRadius,
                MENU_TOKENS.containerPadding,
                // Animations
                "data-[state=open]:animate-in data-[state=closed]:animate-out",
                "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
                "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
                "data-[side=bottom]:slide-in-from-top-2",
                "data-[side=left]:slide-in-from-right-2",
                "data-[side=right]:slide-in-from-left-2",
                "data-[side=top]:slide-in-from-bottom-2",
                className
            )}
            {...props}
        />
    </DropdownMenuPrimitive.Portal>
));
ContextMenuContent.displayName = "ContextMenuContent";

// ─────────────────────────────────────────────────────────────────────────────
// ContextMenuItem
// ─────────────────────────────────────────────────────────────────────────────

interface ContextMenuItemProps
    extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> {
    icon?: any;
    shortcut?: string;
    destructive?: boolean;
}

const ContextMenuItem = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Item>,
    ContextMenuItemProps
>(({ className, icon, shortcut, destructive, children, ...props }, ref) => (
    <DropdownMenuPrimitive.Item
        ref={ref}
        className={cn(
            "relative flex cursor-pointer select-none items-center outline-none transition-colors",
            "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
            MENU_TOKENS.itemText,
            MENU_TOKENS.itemHeight,
            MENU_TOKENS.itemRadius,
            MENU_TOKENS.itemPadding,
            MENU_TOKENS.itemGap,
            destructive ? MENU_TOKENS.destructive : MENU_TOKENS.itemHover,
            className
        )}
        {...props}
    >
        {icon && (
            <Icon
                data={icon}
                size={MENU_TOKENS.iconSize}
                className={cn(MENU_TOKENS.iconColor, destructive && "text-red-400")}
            />
        )}
        <span className="flex-1">{children}</span>
        {shortcut && (
            <span className={MENU_TOKENS.shortcutText}>{shortcut}</span>
        )}
    </DropdownMenuPrimitive.Item>
));
ContextMenuItem.displayName = "ContextMenuItem";

// ─────────────────────────────────────────────────────────────────────────────
// ContextMenuLabel
// ─────────────────────────────────────────────────────────────────────────────

const ContextMenuLabel = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Label>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
>(({ className, ...props }, ref) => (
    <DropdownMenuPrimitive.Label
        ref={ref}
        className={cn(
            "px-2.5 py-1.5 select-none",
            MENU_TOKENS.labelText,
            className
        )}
        {...props}
    />
));
ContextMenuLabel.displayName = "ContextMenuLabel";

// ─────────────────────────────────────────────────────────────────────────────
// ContextMenuSeparator
// ─────────────────────────────────────────────────────────────────────────────

const ContextMenuSeparator = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
    <DropdownMenuPrimitive.Separator
        ref={ref}
        className={cn(
            "-mx-1.5 my-1.5 h-px",
            MENU_TOKENS.separator,
            className
        )}
        {...props}
    />
));
ContextMenuSeparator.displayName = "ContextMenuSeparator";

// ─────────────────────────────────────────────────────────────────────────────
// ContextMenuSubTrigger
// ─────────────────────────────────────────────────────────────────────────────

interface ContextMenuSubTriggerProps
    extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> {
    icon?: any;
}

const ContextMenuSubTrigger = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
    ContextMenuSubTriggerProps
>(({ className, icon, children, ...props }, ref) => (
    <DropdownMenuPrimitive.SubTrigger
        ref={ref}
        className={cn(
            "flex cursor-pointer select-none items-center outline-none transition-colors",
            "data-[state=open]:bg-[#2c2c2e]",
            MENU_TOKENS.itemText,
            MENU_TOKENS.itemHeight,
            MENU_TOKENS.itemRadius,
            MENU_TOKENS.itemPadding,
            MENU_TOKENS.itemGap,
            MENU_TOKENS.itemHover,
            className
        )}
        {...props}
    >
        {icon && (
            <Icon data={icon} size={MENU_TOKENS.iconSize} className={MENU_TOKENS.iconColor} />
        )}
        <span className="flex-1">{children}</span>
        <Icon data={ChevronRight} size={12} className={MENU_TOKENS.iconColor} />
    </DropdownMenuPrimitive.SubTrigger>
));
ContextMenuSubTrigger.displayName = "ContextMenuSubTrigger";

// ─────────────────────────────────────────────────────────────────────────────
// ContextMenuSubContent
// ─────────────────────────────────────────────────────────────────────────────

const ContextMenuSubContent = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => (
    <DropdownMenuPrimitive.SubContent
        ref={ref}
        className={cn(
            "z-50 min-w-[140px] overflow-hidden",
            MENU_TOKENS.container,
            MENU_TOKENS.containerRadius,
            MENU_TOKENS.containerPadding,
            // Animations
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            "data-[side=bottom]:slide-in-from-top-2",
            "data-[side=left]:slide-in-from-right-2",
            "data-[side=right]:slide-in-from-left-2",
            "data-[side=top]:slide-in-from-bottom-2",
            className
        )}
        {...props}
    />
));
ContextMenuSubContent.displayName = "ContextMenuSubContent";

// ─────────────────────────────────────────────────────────────────────────────
// ContextMenuShortcut (helper)
// ─────────────────────────────────────────────────────────────────────────────

const ContextMenuShortcut = ({
    className,
    ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
    <span
        className={cn(MENU_TOKENS.shortcutText, className)}
        {...props}
    />
);
ContextMenuShortcut.displayName = "ContextMenuShortcut";

// ─────────────────────────────────────────────────────────────────────────────
// Exports
// ─────────────────────────────────────────────────────────────────────────────

export {
    ContextMenu,
    ContextMenuTrigger,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuSeparator,
    ContextMenuGroup,
    ContextMenuPortal,
    ContextMenuSub,
    ContextMenuSubTrigger,
    ContextMenuSubContent,
    ContextMenuRadioGroup,
    ContextMenuShortcut,
    // Export tokens for consistency
    MENU_TOKENS,
};
