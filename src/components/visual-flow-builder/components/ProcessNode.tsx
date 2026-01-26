
import React, { memo } from 'react';
import { Card, Text, Icon } from '@gravity-ui/uikit';
import { FlowNode } from '../types';
import {
    Play,
    Flag,
    Gear,
    Diamond,
    ArrowRotateRight,
    Xmark,
    Sliders
} from '@gravity-ui/icons';
import { cn } from '@/lib/utils';
import { useDraggable } from '@dnd-kit/core';
import { useFlowStore } from '../store';

interface ProcessNodeProps {
    node: FlowNode;
}

const iconMap: Record<string, any> = {
    start: Play,
    end: Flag,
    action: Gear,
    condition: Diamond,
    loop: ArrowRotateRight
};

// Unified design system styling matching /login
const nodeStyles: Record<string, {
    card: string;
    icon: string;
    iconBg: string;
}> = {
    start: {
        card: 'bg-surface',
        icon: 'text-success',
        iconBg: 'bg-success/10'
    },
    end: {
        card: 'bg-surface',
        icon: 'text-foreground/70',
        iconBg: 'bg-surface-muted'
    },
    action: {
        card: 'bg-surface',
        icon: 'text-foreground/70',
        iconBg: 'bg-surface-muted'
    },
    condition: {
        card: 'bg-surface',
        icon: 'text-warning',
        iconBg: 'bg-warning/10'
    },
    loop: {
        card: 'bg-surface',
        icon: 'text-foreground/70',
        iconBg: 'bg-surface-muted'
    }
};

export const ProcessNode = memo(({ node }: ProcessNodeProps) => {
    const IconComponent = node.data.icon || iconMap[node.type] || Gear;
    const style = nodeStyles[node.type] || nodeStyles['action'];

    // Disable dragging for start and end nodes
    const canDrag = node.type !== 'start' && node.type !== 'end';

    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: node.id,
        disabled: !canDrag,
        data: {
            origin: 'canvas',
            type: node.type,
            title: node.data.title,
            icon: node.data.icon
        }
    });

    const dragStyle = isDragging ? { opacity: 0.3 } : undefined;
    const isNew = node.data.isNew;

    return (
        <div
            className="relative z-10 group touch-none flow-node-entity"
            style={{
                opacity: isDragging ? 0.4 : 1,
                transition: 'opacity 0.2s ease-out',
                ...(isNew ? {
                    animation: 'nodeAppear 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
                } : {})
            }}
        >
            <div ref={setNodeRef} style={dragStyle} {...listeners} {...attributes}
                onPointerDown={(e) => {
                    // CRITICAL: Stop event from bubbling to Canvas drag handler
                    // When dragging a node, the camera must FREEZE
                    e.stopPropagation();
                }}
            >
                <Card
                    className={cn(
                        "w-[280px] p-3 flex items-center gap-3 transition-all duration-200",
                        style.card,
                        "rounded-[12px]",
                        "menu-item-hover",
                        canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-default"
                    )}
                    size='l'
                    view="flat"
                    style={{
                        boxShadow: '0 4px 16px 0 rgb(0 0 0 / 0.08)'
                    }}
                >
                    {/* Drag Handle Icon (Left) - Only for draggable nodes */}
                    {canDrag && (
                        <div className="flex-shrink-0 text-foreground/40 cursor-grab">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <circle cx="5" cy="4" r="1.5" />
                                <circle cx="11" cy="4" r="1.5" />
                                <circle cx="5" cy="8" r="1.5" />
                                <circle cx="11" cy="8" r="1.5" />
                                <circle cx="5" cy="12" r="1.5" />
                                <circle cx="11" cy="12" r="1.5" />
                            </svg>
                        </div>
                    )}

                    {/* Icon Container */}
                    <div className={cn(
                        "w-7 h-7 rounded-[8px] flex items-center justify-center flex-shrink-0 transition-colors",
                        style.iconBg
                    )}>
                        <Icon data={IconComponent} size={16} className={style.icon} />
                    </div>

                    {/* Title */}
                    <div className="flex-1 min-w-0">
                        <Text
                            variant="subheader-1"
                            className="text-foreground font-semibold truncate text-[13px]"
                        >
                            {node.data.title}
                        </Text>
                    </div>

                    {/* Action Buttons (Right) - Only for draggable nodes */}
                    {canDrag && (
                        <div className="flex items-center gap-0.5 flex-shrink-0">
                            {/* Settings Button */}
                            <button
                                className={cn(
                                    "p-1.5 rounded-[8px] menu-item-hover",
                                    "text-foreground/50 hover:text-foreground/90",
                                    "transition-colors cursor-pointer"
                                )}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    console.log('Settings', node.id);
                                }}
                            >
                                <Icon data={Sliders} size={14} />
                            </button>

                            {/* Delete Button */}
                            <button
                                className="group/delete p-1 rounded-[8px] transition-colors cursor-pointer"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    useFlowStore.getState().removeNode(node.id);
                                }}
                            >
                                <Icon
                                    data={Xmark}
                                    size={14}
                                    className="text-foreground/40 group-hover/delete:text-destructive transition-colors"
                                />
                            </button>
                        </div>
                    )}

                    {/* Status Indicator - Subtle accent */}
                    {node.data.status === 'running' && (
                        <div className="absolute right-2 top-2 w-2 h-2 rounded-full bg-brand-red animate-pulse" />
                    )}
                </Card>
            </div>
        </div>
    );
});
