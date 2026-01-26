import React from 'react';
import { Card, Icon, Text, Button } from '@gravity-ui/uikit';
import { cn } from '@/lib/utils';
import { Gear, Play, Xmark, EllipsisVertical, CirclePlus, Diamond, ArrowRotateRight, LayoutList } from '@gravity-ui/icons';
import type { FlowNode, NodeType } from '../types';

const iconMap: Record<NodeType, any> = {
    start: Play,
    action: CirclePlus,
    end: Gear,
    condition: Diamond,
    loop: ArrowRotateRight,
    group: LayoutList,
};

const nodeStyles: Record<NodeType, { card: string }> = {
    start: { card: 'bg-green-50 dark:bg-green-900/20' },
    action: { card: 'bg-surface' },
    end: { card: 'bg-red-50 dark:bg-red-900/20' },
    condition: { card: 'bg-blue-50 dark:bg-blue-900/20' },
    loop: { card: 'bg-purple-50 dark:bg-purple-900/20' },
    group: { card: 'bg-amber-50 dark:bg-amber-900/20' },
};

export interface NodeCardProps {
    node: FlowNode;
    canDrag?: boolean;
    isOverlay?: boolean;
    isPlaceholder?: boolean;
    onDelete?: () => void;
}

export const NodeCard = ({ node, canDrag = true, isOverlay = false, isPlaceholder = false, onDelete }: NodeCardProps) => {
    const IconComponent = node.data.icon || iconMap[node.type] || CirclePlus;
    const style = nodeStyles[node.type] || nodeStyles['action'];

    return (
        <Card
            className={cn(
                "w-[320px] p-3 relative group",
                "rounded-[16px]",
                // ПЛАВНЫЕ ПЕРЕХОДЫ для opacity и colors
                "transition-all duration-300 ease-out",

                // Flex container
                "flex items-center gap-3",

                // Стили Placeholder vs Normal
                isPlaceholder
                    ? "border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-transparent opacity-50 shadow-none"
                    : cn(style.card, "border-2 border-transparent opacity-100"),

                // Ховер и курсоры
                !isPlaceholder && "hover:shadow-md hover:border-zinc-200 dark:hover:border-zinc-700",
                canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-default",

                // Overlay (тень)
                isOverlay && !isPlaceholder && "shadow-2xl cursor-grabbing ring-1 ring-black/5"
            )}
            size='l'
        >
            {/* Оборачиваем контент, чтобы скрывать его при placeholder */}
            <div className={cn("contents", isPlaceholder && "opacity-0")}>

                {/* 1. Drag Handle (Ручка слева) */}
                {canDrag && (
                    <div className="flex-shrink-0 text-zinc-300 dark:text-zinc-600 hover:text-zinc-500 cursor-grab -ml-1">
                        <Icon data={EllipsisVertical} size={14} />
                    </div>
                )}

                {/* 2. Icon (Квадратик с иконкой) */}
                <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                    "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                )}>
                    <Icon data={IconComponent} size={16} />
                </div>

                {/* 3. Text Content (Заголовок) */}
                <div className="flex-1 min-w-0 flex flex-col justify-center mr-8"> {/* mr-8 чтобы текст не наезжал на кнопки */}
                    <Text className="text-foreground font-medium text-[14px] leading-tight truncate">
                        {node.data.title || "Action Node"}
                    </Text>
                    {node.data.description && (
                        <Text className="text-zinc-400 text-[12px] mt-0.5 truncate">
                            {node.data.description}
                        </Text>
                    )}
                </div>

                {/* 4. Action Buttons (Справа, появляются при наведении) */}
                {canDrag && !isOverlay && (
                    <div className="absolute right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        {/* Settings Button */}
                        <Button
                            view="flat"
                            size="s"
                            className="text-zinc-400 hover:text-zinc-700 w-7 h-7"
                            onClick={(e) => {
                                e.stopPropagation();
                                console.log("Open settings");
                            }}
                        >
                            <Icon data={Gear} size={14} />
                        </Button>

                        {/* Delete Button */}
                        <Button
                            view="flat"
                            size="s"
                            className="text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 w-7 h-7"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete?.();
                            }}
                        >
                            <Icon data={Xmark} size={14} />
                        </Button>
                    </div>
                )}
            </div>
        </Card>
    );
};
