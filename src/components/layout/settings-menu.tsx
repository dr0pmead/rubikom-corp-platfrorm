"use client";

import { useState, useRef, useEffect } from 'react';
import { useRouter } from "next/navigation";
import { Icon } from '@gravity-ui/uikit';
import { CustomTooltip } from '@/components/ui/custom-tooltip';
import {
    Gear,
    Persons,
    Briefcase,
    ShieldCheck,
    CircleQuestion
} from '@gravity-ui/icons';

interface SettingsMenuItem {
    icon: any;
    label: string;
    onClick: () => void;
}

interface SettingsMenuProps {
    isCollapsed: boolean;
}

const MENU_ITEMS: SettingsMenuItem[][] = [
    [
        {
            icon: Gear,
            label: 'Настройки профиля',
            onClick: () => console.log('Profile settings')
        },
        {
            icon: Gear,
            label: 'Настройки системы',
            onClick: () => console.log('System settings')
        }
    ],
    [
        {
            icon: Persons,
            label: 'Управление пользователями',
            onClick: () => console.log('User management')
        },
        {
            icon: Briefcase,
            label: 'Настройка интеграций',
            onClick: () => console.log('Integrations')
        }
    ],
    [
        {
            icon: ShieldCheck,
            label: 'Безопасность',
            onClick: () => console.log('Security')
        },
        {
            icon: CircleQuestion,
            label: 'Помощь',
            onClick: () => console.log('Help')
        }
    ]
];

export function SettingsMenu({ isCollapsed }: SettingsMenuProps) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    const menuItems = MENU_ITEMS.map((group, groupIndex) =>
        group.map((item, itemIndex) => {
            if (groupIndex === 0 && itemIndex === 0) {
                return { ...item, onClick: () => router.push("/settings") };
            }
            return item;
        })
    );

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
        <div ref={menuRef} className="relative">
            {/* Settings Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    menu-item-hover relative z-10
                    w-full flex items-center gap-3 px-3 py-3 rounded-[12px] text-foreground/80
                    hover:text-foreground transition-all duration-200 cursor-pointer
                `}
            >
                <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center ml-0.5">
                    <Icon data={Gear} size={20} />
                </div>
                {!isCollapsed && <span className="text-[14px] font-medium sidebar-label">Настройки</span>}
            </button>

            {/* Dropdown Menu */}
            
                {isOpen && (
                    <div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="absolute bottom-full left-6 mb-2 min-w-[260px] bg-surface rounded-[16px] overflow-hidden border border-border/20"
                        style={{
                            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)',
                            zIndex: 1000
                        }}
                    >
                        <div className="py-1.5">
                            {menuItems.map((group, groupIndex) => (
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
                                    {groupIndex < MENU_ITEMS.length - 1 && (
                                        <div className="my-1.5 mx-3 border-t border-border/20" />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            
        </div>
    );
}
