"use client";

import { useState, useRef, useEffect, ReactNode } from 'react';
import { Icon } from '@gravity-ui/uikit';

export interface ActionMenuItem {
    icon: any;
    label: string;
    onClick: () => void;
}

export interface ActionMenuProps {
    trigger: ReactNode;
    items: ActionMenuItem[][]; // Array of groups
    align?: "start" | "end";
    side?: "top" | "bottom";
}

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

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const handleItemClick = (onClick: () => void) => {
        onClick();
        setIsOpen(false);
    };

    return (
        <div ref={menuRef} className="relative inline-block">
            <div onClick={() => setIsOpen(!isOpen)} className="cursor-pointer">
                {trigger}
            </div>

            {isOpen && (
                <div
                    className={`
                        absolute min-w-[220px] bg-surface rounded-[16px] overflow-hidden border border-border/20
                        z-[1000]
                        ${side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'}
                        ${align === 'end' ? 'right-0' : 'left-0'}
                    `}
                    style={{
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)',
                        animation: 'fadeIn 0.15s ease-out'
                    }}
                >
                    <div className="py-1.5">
                        {items.map((group, groupIndex) => (
                            <div key={groupIndex}>
                                {group.map((item, itemIndex) => (
                                    <button
                                        key={itemIndex}
                                        onClick={() => handleItemClick(item.onClick)}
                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-foreground/80 hover:bg-[rgba(0,0,0,0.05)] dark:hover:bg-[rgba(255,255,255,0.05)] hover:text-foreground transition-all duration-150"
                                    >
                                        <div className="flex-shrink-0 w-4 h-4 flex items-center justify-center">
                                            <Icon data={item.icon} size={16} />
                                        </div>
                                        <span className="text-[13px] font-medium whitespace-nowrap">{item.label}</span>
                                    </button>
                                ))}
                                {groupIndex < items.length - 1 && (
                                    <div className="my-1.5 mx-3 border-t border-border/20" />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
            <style jsx>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(${side === 'top' ? '10px' : '-10px'}) scale(0.95); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
            `}</style>
        </div>
    );
}
