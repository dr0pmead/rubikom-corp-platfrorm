'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@gravity-ui/uikit';
import { CustomTooltip } from '@/components/ui/custom-tooltip';

interface MenuItem {
    href: string;
    label: string;
    icon: any;
    permission?: string;
}

interface MenuItemProps {
    item: MenuItem;
    isCollapsed: boolean;
}

export function MenuItem({ item, isCollapsed }: MenuItemProps) {
    const pathname = usePathname();
    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

    return (
        <CustomTooltip content={item.label} placement="right" disabled={!isCollapsed}>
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
}
