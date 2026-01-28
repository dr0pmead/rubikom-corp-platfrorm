
import React from 'react';
import { Text, Icon } from '@gravity-ui/uikit';
import { useDraggable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { NODE_LIBRARY } from '../config/node-registry';

export const Sidebar = () => {
    return (
        <div
            className="pointer-events-auto bg-[var(--color-surface)] border border-[var(--color-border)] flex flex-col rounded-2xl shadow-lg dark:shadow-2xl overflow-hidden w-[300px]"
            onPointerDown={(e) => e.stopPropagation()}
        >
            <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
                <Text variant="subheader-2" className="text-[var(--flow-node-text-primary)] font-semibold">Toolbox</Text>
            </div>

            <div className="p-4 space-y-6 overflow-y-auto max-h-[600px]">
                {NODE_LIBRARY.map(group => (
                    group.items.length > 0 && (
                        <ToolboxSection key={group.id} title={group.label} items={group.items} />
                    )
                ))}
            </div>
        </div>
    );
};

const ToolboxSection = ({ title, items }: { title: string; items: any[] }) => (
    <div>
        <Text variant="caption-1" className="text-[var(--flow-node-text-secondary)] uppercase font-semibold tracking-wider mb-3 block text-[11px]">{title}</Text>
        <div className="space-y-2">
            {items.map(item => <ToolboxItem key={item.id} item={item} />)}
        </div>
    </div>
);

const ToolboxItem = ({ item }: { item: any }) => {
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
                "flex items-center gap-3 p-3 rounded-lg transition-all duration-200",
                "bg-[var(--color-surface)]",
                "border border-[var(--color-border)]",
                "hover:border-[var(--border-hover)]",
                "hover:bg-[var(--surface-hover)]",
                "cursor-grab active:cursor-grabbing",
                isDragging && "opacity-50"
            )}
        >
            <div className="p-1.5 rounded bg-[var(--color-muted)] text-[var(--flow-node-text-primary)]">
                <Icon data={item.icon} size={16} />
            </div>
            <Text className="text-[var(--flow-node-text-primary)] font-medium text-[13px]">{item.label}</Text>
        </div>
    );
};
