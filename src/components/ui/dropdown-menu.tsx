"use client"

import * as React from "react"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { Icon } from "@gravity-ui/uikit"
import { ChevronRight, Check } from "@gravity-ui/icons"
import { cn } from "@/lib/utils"

// ─────────────────────────────────────────────────────────────────────────────
// Design Tokens (Yandex/Apple Commercial Style)
// Same as ActionMenu for system-wide consistency
// ─────────────────────────────────────────────────────────────────────────────

const MENU_TOKENS = {
    // Container
    containerBg: "#1c1c1e",
    containerBorder: "rgba(58, 58, 60, 0.8)",
    containerShadow: "0 12px 40px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.2)",
    containerRadius: "12px",
    containerPadding: "6px",

    // Item
    itemHeight: "36px",
    itemRadius: "8px",
    itemPaddingX: "12px",
    itemGap: "10px",
    itemFontSize: "13px",
    itemFontWeight: "500",
    itemTextColor: "#fafafa",
    itemTextMuted: "#a1a1aa",
    itemHoverBg: "rgba(255, 255, 255, 0.08)",

    // Icon
    iconSize: 16,
    iconColor: "#71717a",

    // Separator
    separatorColor: "rgba(255, 255, 255, 0.08)",

    // Destructive
    destructiveText: "#f87171",
    destructiveHoverBg: "rgba(248, 113, 113, 0.12)",
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Root Components
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenu = DropdownMenuPrimitive.Root
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger
const DropdownMenuGroup = DropdownMenuPrimitive.Group
const DropdownMenuPortal = DropdownMenuPrimitive.Portal
const DropdownMenuSub = DropdownMenuPrimitive.Sub
const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuContent
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuContent = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 8, ...props }, ref) => (
    <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
            ref={ref}
            sideOffset={sideOffset}
            className={cn(
                "z-50 min-w-[180px] overflow-hidden",
                "data-[state=open]:animate-in data-[state=closed]:animate-out",
                "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
                "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
                "data-[side=bottom]:slide-in-from-top-2",
                "data-[side=left]:slide-in-from-right-2",
                "data-[side=right]:slide-in-from-left-2",
                "data-[side=top]:slide-in-from-bottom-2",
                className
            )}
            style={{
                background: MENU_TOKENS.containerBg,
                border: `1px solid ${MENU_TOKENS.containerBorder}`,
                borderRadius: MENU_TOKENS.containerRadius,
                boxShadow: MENU_TOKENS.containerShadow,
                backdropFilter: "blur(20px)",
                padding: MENU_TOKENS.containerPadding,
            }}
            {...props}
        />
    </DropdownMenuPrimitive.Portal>
))
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuItem
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuItem = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Item>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
        inset?: boolean
    }
>(({ className, inset, ...props }, ref) => (
    <DropdownMenuPrimitive.Item
        ref={ref}
        className={cn(
            "relative flex cursor-pointer select-none items-center outline-none transition-colors",
            "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
            "[&_svg]:pointer-events-none [&_svg]:shrink-0",
            inset && "pl-8",
            className
        )}
        style={{
            height: MENU_TOKENS.itemHeight,
            borderRadius: MENU_TOKENS.itemRadius,
            paddingLeft: MENU_TOKENS.itemPaddingX,
            paddingRight: MENU_TOKENS.itemPaddingX,
            gap: MENU_TOKENS.itemGap,
            fontSize: MENU_TOKENS.itemFontSize,
            fontWeight: MENU_TOKENS.itemFontWeight,
            color: MENU_TOKENS.itemTextColor,
        }}
        onMouseEnter={(e) => {
            const target = e.currentTarget;
            const isDestructive = target.classList.contains('text-red-400');
            target.style.background = isDestructive
                ? MENU_TOKENS.destructiveHoverBg
                : MENU_TOKENS.itemHoverBg;
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
        }}
        {...props}
    />
))
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuSubTrigger
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuSubTrigger = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
        inset?: boolean
    }
>(({ className, inset, children, ...props }, ref) => (
    <DropdownMenuPrimitive.SubTrigger
        ref={ref}
        className={cn(
            "flex cursor-pointer select-none items-center outline-none transition-colors",
            "data-[state=open]:bg-[rgba(255,255,255,0.08)]",
            "[&_svg]:pointer-events-none [&_svg]:shrink-0",
            inset && "pl-8",
            className
        )}
        style={{
            height: MENU_TOKENS.itemHeight,
            borderRadius: MENU_TOKENS.itemRadius,
            paddingLeft: MENU_TOKENS.itemPaddingX,
            paddingRight: MENU_TOKENS.itemPaddingX,
            gap: MENU_TOKENS.itemGap,
            fontSize: MENU_TOKENS.itemFontSize,
            fontWeight: MENU_TOKENS.itemFontWeight,
            color: MENU_TOKENS.itemTextColor,
        }}
        {...props}
    >
        {children}
        <Icon data={ChevronRight} size={12} className="ml-auto" style={{ color: MENU_TOKENS.iconColor }} />
    </DropdownMenuPrimitive.SubTrigger>
))
DropdownMenuSubTrigger.displayName = DropdownMenuPrimitive.SubTrigger.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuSubContent
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuSubContent = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => (
    <DropdownMenuPrimitive.SubContent
        ref={ref}
        className={cn(
            "z-50 min-w-[160px] overflow-hidden",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            "data-[side=bottom]:slide-in-from-top-2",
            "data-[side=left]:slide-in-from-right-2",
            "data-[side=right]:slide-in-from-left-2",
            "data-[side=top]:slide-in-from-bottom-2",
            className
        )}
        style={{
            background: MENU_TOKENS.containerBg,
            border: `1px solid ${MENU_TOKENS.containerBorder}`,
            borderRadius: MENU_TOKENS.containerRadius,
            boxShadow: MENU_TOKENS.containerShadow,
            backdropFilter: "blur(20px)",
            padding: MENU_TOKENS.containerPadding,
        }}
        {...props}
    />
))
DropdownMenuSubContent.displayName = DropdownMenuPrimitive.SubContent.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuCheckboxItem
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuCheckboxItem = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
    <DropdownMenuPrimitive.CheckboxItem
        ref={ref}
        className={cn(
            "relative flex cursor-pointer select-none items-center outline-none transition-colors",
            "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
            className
        )}
        style={{
            height: MENU_TOKENS.itemHeight,
            borderRadius: MENU_TOKENS.itemRadius,
            paddingLeft: "32px",
            paddingRight: MENU_TOKENS.itemPaddingX,
            fontSize: MENU_TOKENS.itemFontSize,
            fontWeight: MENU_TOKENS.itemFontWeight,
            color: MENU_TOKENS.itemTextColor,
        }}
        checked={checked}
        onMouseEnter={(e) => { e.currentTarget.style.background = MENU_TOKENS.itemHoverBg; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        {...props}
    >
        <span className="absolute left-3 flex h-4 w-4 items-center justify-center">
            <DropdownMenuPrimitive.ItemIndicator>
                <Icon data={Check} size={14} style={{ color: MENU_TOKENS.itemTextColor }} />
            </DropdownMenuPrimitive.ItemIndicator>
        </span>
        {children}
    </DropdownMenuPrimitive.CheckboxItem>
))
DropdownMenuCheckboxItem.displayName = DropdownMenuPrimitive.CheckboxItem.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuRadioItem
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuRadioItem = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
    <DropdownMenuPrimitive.RadioItem
        ref={ref}
        className={cn(
            "relative flex cursor-pointer select-none items-center outline-none transition-colors",
            "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
            className
        )}
        style={{
            height: MENU_TOKENS.itemHeight,
            borderRadius: MENU_TOKENS.itemRadius,
            paddingLeft: "32px",
            paddingRight: MENU_TOKENS.itemPaddingX,
            fontSize: MENU_TOKENS.itemFontSize,
            fontWeight: MENU_TOKENS.itemFontWeight,
            color: MENU_TOKENS.itemTextColor,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = MENU_TOKENS.itemHoverBg; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        {...props}
    >
        <span className="absolute left-3 flex h-4 w-4 items-center justify-center">
            <DropdownMenuPrimitive.ItemIndicator>
                <div className="h-2 w-2 rounded-full" style={{ background: MENU_TOKENS.itemTextColor }} />
            </DropdownMenuPrimitive.ItemIndicator>
        </span>
        {children}
    </DropdownMenuPrimitive.RadioItem>
))
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuLabel
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuLabel = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Label>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
        inset?: boolean
    }
>(({ className, inset, ...props }, ref) => (
    <DropdownMenuPrimitive.Label
        ref={ref}
        className={cn(
            "select-none uppercase tracking-wider",
            inset && "pl-8",
            className
        )}
        style={{
            paddingLeft: MENU_TOKENS.itemPaddingX,
            paddingRight: MENU_TOKENS.itemPaddingX,
            paddingTop: "8px",
            paddingBottom: "6px",
            fontSize: "11px",
            fontWeight: 600,
            color: MENU_TOKENS.iconColor,
        }}
        {...props}
    />
))
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuSeparator
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuSeparator = React.forwardRef<
    React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
    <DropdownMenuPrimitive.Separator
        ref={ref}
        className={cn("-mx-1.5 my-1.5 h-px", className)}
        style={{ background: MENU_TOKENS.separatorColor }}
        {...props}
    />
))
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName

// ─────────────────────────────────────────────────────────────────────────────
// DropdownMenuShortcut
// ─────────────────────────────────────────────────────────────────────────────

const DropdownMenuShortcut = ({
    className,
    ...props
}: React.HTMLAttributes<HTMLSpanElement>) => {
    return (
        <span
            className={cn("ml-auto tracking-widest", className)}
            style={{ fontSize: "11px", color: "#52525b" }}
            {...props}
        />
    )
}
DropdownMenuShortcut.displayName = "DropdownMenuShortcut"

// ─────────────────────────────────────────────────────────────────────────────
// Exports
// ─────────────────────────────────────────────────────────────────────────────

export {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuGroup,
    DropdownMenuPortal,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuRadioGroup,
    // Export tokens for consistency
    MENU_TOKENS,
}
