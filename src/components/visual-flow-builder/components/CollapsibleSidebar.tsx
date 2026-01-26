import React, { useState } from 'react';
import { Text, Icon } from '@gravity-ui/uikit';
import {
    Gear,
    Diamond,
    ArrowRotateRight,
    ChevronRight,
    FileText,
    ListCheck,
    Wrench,
    Bell,
    Calendar,
    Persons,
    Database,
    Globe,
    LayoutList
} from '@gravity-ui/icons';
import { useDraggable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';

// Sidebar data structure matching the screenshot
const sidebarGroups = [
    {
        id: 'document',
        title: 'Обработка документа',
        items: [
            { id: 'doc-create', label: 'Создать документ', icon: FileText, type: 'action' },
            { id: 'doc-validate', label: 'Валидация', icon: ListCheck, type: 'action' },
        ]
    },
    {
        id: 'tasks',
        title: 'Задания',
        items: [
            { id: 'task-create', label: 'Создать задачу', icon: ListCheck, type: 'action' },
            { id: 'task-assign', label: 'Назначить исполнителя', icon: Persons, type: 'action' },
        ]
    },
    {
        id: 'constructions',
        title: 'Конструкции',
        items: [
            { id: 'condition', label: 'Условие', icon: Diamond, type: 'condition' },
            { id: 'loop', label: 'Цикл', icon: ArrowRotateRight, type: 'loop' },
        ]
    },
    {
        id: 'notifications',
        title: 'Уведомления',
        items: [
            { id: 'notify-email', label: 'Email уведомление', icon: Bell, type: 'action' },
            { id: 'notify-push', label: 'Push уведомление', icon: Bell, type: 'action' },
        ]
    },
    {
        id: 'actions',
        title: 'Действия приложений',
        items: [
            { id: 'app-action', label: 'Выполнить действие', icon: Gear, type: 'action' },
        ]
    },
    {
        id: 'calendar',
        title: 'Календарь',
        items: [
            { id: 'event-create', label: 'Создать событие', icon: Calendar, type: 'action' },
        ]
    },
    {
        id: 'database',
        title: 'База данных',
        items: [
            { id: 'db-query', label: 'Запрос к БД', icon: Database, type: 'action' },
        ]
    },
];

export const CollapsibleSidebar = () => {
    return (
        <aside
            className="pointer-events-auto w-[280px] bg-surface rounded-[24px] p-3 flex flex-col gap-1 overflow-y-auto scrollbar-hide"
            style={{
                boxShadow: '0 4px 16px 0 rgb(0 0 0 / 0.08)',
                maxHeight: 'calc(100vh - 48px)'
            }}
        >
            {sidebarGroups.map(group => (
                <SidebarGroup key={group.id} group={group} />
            ))}
        </aside>
    );
};

interface SidebarGroupProps {
    group: typeof sidebarGroups[0];
}

const SidebarGroup = ({ group }: SidebarGroupProps) => {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div className="rounded-[12px] overflow-hidden">
            {/* Group Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className={cn(
                    "w-full px-3 py-2.5 flex items-center gap-2 transition-all duration-200",
                    "menu-item-hover rounded-[12px]",
                    "text-left"
                )}
            >
                <div
                    style={{
                        transform: `rotate(${isExpanded ? 90 : 0}deg)`,
                        transition: 'transform 0.2s'
                    }}
                    className="flex-shrink-0"
                >
                    <Icon data={ChevronRight} size={14} className="text-foreground/70" />
                </div>
                <Text className="text-foreground font-medium text-[13px] flex-1">
                    {group.title}
                </Text>
            </button>

            {/* Group Items */}
            {isExpanded && (
                <div
                    className={cn(
                        "overflow-hidden transition-all duration-200 ease-in-out",
                        isExpanded ? "opacity-100" : "opacity-0 h-0"
                    )}
                    style={{
                        maxHeight: isExpanded ? '500px' : '0'
                    }}
                >
                    <div className="pl-2 pr-1 pb-1 space-y-0.5">
                        {group.items.map(item => (
                            <SidebarItem key={item.id} item={item} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

interface SidebarItemProps {
    item: {
        id: string;
        label: string;
        icon: any;
        type: string;
    };
}

const SidebarItem = ({ item }: SidebarItemProps) => {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: item.id,
        data: {
            origin: 'sidebar',
            type: item.type,
            title: item.label,
            icon: item.icon
        }
    });

    return (
        <div
            ref={setNodeRef}
            {...listeners}
            {...attributes}
            className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-[10px] transition-all duration-150",
                "menu-item-hover",
                "cursor-grab active:cursor-grabbing",
                isDragging && "opacity-50"
            )}
        >
            <div className="w-7 h-7 rounded-[8px] bg-surface-muted flex items-center justify-center flex-shrink-0">
                <Icon data={item.icon} size={16} className="text-foreground/70" />
            </div>
            <Text className="text-foreground/90 text-[13px] font-medium sidebar-label">
                {item.label}
            </Text>
        </div>
    );
};
