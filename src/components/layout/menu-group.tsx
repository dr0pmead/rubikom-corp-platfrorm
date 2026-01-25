'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '@gravity-ui/uikit';
import { ChevronDown, ChevronUp } from '@gravity-ui/icons';
import { CustomTooltip } from '@/components/ui/custom-tooltip';

interface MenuItem {
    href: string;
    label: string;
    icon: any;
    permission?: string;
}

interface MenuGroupProps {
    id: string;
    title: string;
    icon: any;
    items: MenuItem[];
    isExpanded: boolean;
    isCollapsed: boolean;
    onToggle: () => void;
}

export function MenuGroup({ id, title, icon, items, isExpanded, isCollapsed, onToggle }: MenuGroupProps) {
    const pathname = usePathname();

    // Check if any item in the group is active
    const hasActiveItem = items.some(item =>
        pathname === item.href || pathname.startsWith(item.href + '/')
    );

    // Group header should be highlighted ONLY if closed and contains active item
    const shouldHighlightHeader = !isExpanded && hasActiveItem;

    return (
        <div className={`
            rounded-[12px] transition-all duration-200
            ${isExpanded ? 'bg-background/50' : ''}
        `}>
            {/* Group Header - Clickable */}
            <CustomTooltip content={title} placement="right" disabled={!isCollapsed}>
                <button
                    onClick={onToggle}
                    className={`
                        menu-item-hover relative
                        w-full flex items-center gap-3 px-3 py-3 rounded-[12px]
                        transition-all duration-200 cursor-pointer
                        ${shouldHighlightHeader
                            ? 'text-foreground bg-[var(--g-color-base-selection)] active-item'
                            : 'text-foreground/80 hover:text-foreground'
                        }
                    `}
                    style={{ zIndex: shouldHighlightHeader ? 10 : 2 }}
                >
                    <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center ml-0.5">
                        <Icon data={icon} size={20} />
                    </div>
                    {!isCollapsed && (
                        <>
                            <span className="flex-1 text-left text-[14px] font-medium whitespace-nowrap sidebar-label">
                                {title}
                            </span>
                            <Icon
                                data={isExpanded ? ChevronUp : ChevronDown}
                                size={16}
                                className="text-foreground/50 sidebar-arrow"
                            />
                        </>
                    )}
                </button>
            </CustomTooltip>

            {/* Group Items - Collapsible */}
            
                {isExpanded && (
                    <div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                    >
                        <div>
                            {items.map((item) => {
                                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                                return (
                                    <CustomTooltip key={item.href} content={item.label} placement="right" disabled={!isCollapsed}>
                                        <Link href={item.href} prefetch={false}>
                                            <div
                                                className={`
                                                    menu-item-hover relative
                                                    flex items-center gap-3 px-3 py-3 rounded-[12px]
                                                    transition-all duration-200 cursor-pointer
                                                    ${isActive
                                                        ? 'text-foreground bg-[var(--g-color-base-selection)] active-item'
                                                        : 'text-foreground/70 hover:text-foreground'
                                                    }
                                                `}
                                                style={{ zIndex: isActive ? 10 : 2 }}
                                            >
                                                <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center ml-0.5">
                                                    <Icon data={item.icon} size={20} />
                                                </div>
                                                {!isCollapsed && (
                                                    <span className="text-[14px] font-medium whitespace-nowrap flex-1 sidebar-label">
                                                        {item.label}
                                                    </span>
                                                )}
                                            </div>
                                        </Link>
                                    </CustomTooltip>
                                );
                            })}
                        </div>
                    </div>
                )}
            
        </div>
    );
}
