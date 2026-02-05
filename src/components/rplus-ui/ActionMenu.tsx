"use client";

import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// ─────────────────────────────────────────────────────────────────────────────
// Design Tokens (Yandex/Apple Commercial Style)
// System-wide standardized menu styling
// ─────────────────────────────────────────────────────────────────────────────

export const ACTION_MENU_TOKENS = {
    // Container
    container: {
        background: '#1c1c1e',
        border: 'none',
        shadow: '0 12px 40px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.2)',
        blur: 'blur(20px)',
        radius: '12px',
        minWidth: '200px',
        padding: '0px',
    },

    // Item
    item: {
        height: '36px',
        radius: '8px',
        paddingX: '12px',
        gap: '10px',
        fontSize: '13px',
        fontWeight: 500,
        textColor: '#fafafa',
        textColorMuted: '#a1a1aa',
        hoverBg: 'rgba(255, 255, 255, 0.08)',
    },

    // Icon
    icon: {
        size: 16,
        color: '#71717a',
    },

    // Separator
    separator: {
        color: 'rgba(255, 255, 255, 0.08)',
        marginY: '6px',
        marginX: '8px',
    },

    // Destructive
    destructive: {
        textColor: '#f87171',
        iconColor: '#f87171',
        hoverBg: 'rgba(248, 113, 113, 0.12)',
    },
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface ActionMenuItem {
    icon?: any;
    label: string;
    onClick: () => void;
    destructive?: boolean;
    disabled?: boolean;
}

export interface ActionMenuProps {
    trigger: ReactNode;
    items: ActionMenuItem[][]; // Array of groups
    align?: "start" | "end";
    side?: "top" | "bottom";
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function ActionMenu({ trigger, items, align = "end", side = "bottom" }: ActionMenuProps) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsOpen(false);
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);

    const handleItemClick = (item: ActionMenuItem) => {
        if (item.disabled) return;
        item.onClick();
        setIsOpen(false);
    };

    const T = ACTION_MENU_TOKENS;

    return (
        <div ref={menuRef} className="relative inline-block">
            <div
                onClick={() => setIsOpen(!isOpen)}
                className="cursor-pointer"
                data-state={isOpen ? "open" : "closed"}
                style={{
                    // When open, apply focus/active styling to create visual connection
                    ...(isOpen ? {
                        position: 'relative',
                        zIndex: 1001,
                    } : {})
                }}
            >
                {/* Clone trigger element and apply active state styling */}
                {typeof trigger === 'object' && React.isValidElement(trigger)
                    ? React.cloneElement(trigger as React.ReactElement<any>, {
                        style: {
                            ...(trigger as React.ReactElement<any>).props?.style,
                            ...(isOpen ? {
                                background: 'rgba(255, 255, 255, 0.08)',
                                borderRadius: '8px',
                            } : {})
                        },
                        'data-state': isOpen ? 'open' : 'closed',
                    })
                    : trigger
                }
            </div>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: side === 'top' ? 8 : -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: side === 'top' ? 8 : -8, scale: 0.96 }}
                        transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                        className="absolute z-[1000]"
                        style={{
                            [side === 'top' ? 'bottom' : 'top']: '100%',
                            [side === 'top' ? 'marginBottom' : 'marginTop']: '8px',
                            [align === 'end' ? 'right' : 'left']: 0,
                            minWidth: T.container.minWidth,
                            background: T.container.background,
                            border: `1px solid ${T.container.border}`,
                            borderRadius: T.container.radius,
                            boxShadow: T.container.shadow,
                            backdropFilter: T.container.blur,
                            padding: T.container.padding,
                        }}
                    >
                        {items.map((group, groupIndex) => (
                            <div key={groupIndex}>
                                {group.map((item, itemIndex) => {
                                    const isDestructive = item.destructive;
                                    const isDisabled = item.disabled;

                                    return (
                                        <button
                                            key={itemIndex}
                                            onClick={() => handleItemClick(item)}
                                            disabled={isDisabled}
                                            className="w-full flex items-center text-left transition-colors duration-100"
                                            style={{
                                                height: T.item.height,
                                                borderRadius: T.item.radius,
                                                paddingLeft: T.item.paddingX,
                                                paddingRight: T.item.paddingX,
                                                gap: T.item.gap,
                                                fontSize: T.item.fontSize,
                                                fontWeight: T.item.fontWeight,
                                                color: isDestructive
                                                    ? T.destructive.textColor
                                                    : isDisabled
                                                        ? T.item.textColorMuted
                                                        : T.item.textColor,
                                                opacity: isDisabled ? 0.5 : 1,
                                                cursor: isDisabled ? 'not-allowed' : 'pointer',
                                            }}
                                            onMouseEnter={(e) => {
                                                if (!isDisabled) {
                                                    e.currentTarget.style.background = isDestructive
                                                        ? T.destructive.hoverBg
                                                        : T.item.hoverBg;
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = 'transparent';
                                            }}
                                        >
                                            <span className="flex-1 whitespace-nowrap">{item.label}</span>
                                        </button>
                                    );
                                })}

                                {/* Separator between groups */}
                                {groupIndex < items.length - 1 && (
                                    <div
                                        style={{
                                            height: 1,
                                            background: T.separator.color,
                                            marginTop: T.separator.marginY,
                                            marginBottom: T.separator.marginY,
                                            marginLeft: T.separator.marginX,
                                            marginRight: T.separator.marginX,
                                        }}
                                    />
                                )}
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
