
import React from 'react';
import { Text, Icon } from '@gravity-ui/uikit';
import { Gear, Diamond, ArrowRotateRight } from '@gravity-ui/icons';
import { useDraggable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';

export const Sidebar = () => {
    return (
        <div className="pointer-events-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 flex flex-col rounded-2xl shadow-lg dark:shadow-2xl overflow-hidden w-[300px]">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800">
                <Text variant="subheader-2" className="text-zinc-900 dark:text-zinc-100 font-semibold">Toolbox</Text>
            </div>

            <div className="p-4 space-y-6 overflow-y-auto max-h-[600px]">
                <ToolboxSection title="Actions" items={[
                    { id: 'action-1', type: 'action', label: 'Execute Action', icon: Gear },
                ]} />

                <ToolboxSection title="Logic" items={[
                    { id: 'condition-1', type: 'condition', label: 'Condition', icon: Diamond },
                    { id: 'loop-1', type: 'loop', label: 'Loop', icon: ArrowRotateRight },
                ]} />
            </div>
        </div>
    );
};

const ToolboxSection = ({ title, items }: { title: string; items: any[] }) => (
    <div>
        <Text variant="caption-1" className="text-zinc-500 dark:text-zinc-400 uppercase font-semibold tracking-wider mb-3 block text-[11px]">{title}</Text>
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
                "bg-zinc-50 dark:bg-zinc-800",
                "border border-zinc-200 dark:border-zinc-700",
                "hover:border-zinc-400 dark:hover:border-zinc-600",
                "hover:bg-zinc-100 dark:hover:bg-zinc-700",
                "cursor-grab active:cursor-grabbing",
                isDragging && "opacity-50"
            )}
        >
            <div className="p-1.5 rounded bg-zinc-100 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                <Icon data={item.icon} size={16} />
            </div>
            <Text className="text-zinc-900 dark:text-zinc-100 font-medium text-[13px]">{item.label}</Text>
        </div>
    );
};
