'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '@gravity-ui/uikit';
import { ChevronDown, ChevronUp } from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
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
    onHoverOpen?: () => void;
    onHoverClose?: () => void;
}

export function MenuGroup({ id, title, icon, items, isExpanded, isCollapsed, onToggle, onHoverOpen, onHoverClose }: MenuGroupProps) {
    const pathname = usePathname();
    const listRef = useRef<HTMLDivElement>(null);

    // Check if any item in the group is active
    const hasActiveItem = items.some(item =>
        pathname === item.href || pathname.startsWith(item.href + '/')
    );

    // Group header should be highlighted ONLY if closed and contains active item
    const shouldHighlightHeader = !isExpanded && hasActiveItem;

    useEffect(() => {
        if (!isExpanded || !listRef.current) return;
        const targets = Array.from(listRef.current.children);
        if (targets.length === 0) return;

        gsap.fromTo(
            targets,
            { opacity: 0, y: 6 },
            { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out', stagger: 0.03 }
        );
    }, [isExpanded]);

    return (
        <div
            className={`
                relative rounded-[12px] transition-all duration-200
                ${isExpanded ? 'bg-background/50' : ''}
            `}
            onMouseEnter={onHoverOpen}
            onMouseLeave={onHoverClose}
        >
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
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        key={`${id}-items`}
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="overflow-hidden"
                    >
                        <div ref={listRef}>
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
                                                    {item.icon ? (
                                                        <Icon data={item.icon} size={20} />
                                                    ) : (
                                                        <div className="h-2 w-2 rounded-full bg-foreground/40" />
                                                    )}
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
                    </motion.div>
                )}
            </AnimatePresence>

            {isExpanded && isCollapsed && null}
        </div>
    );
}
