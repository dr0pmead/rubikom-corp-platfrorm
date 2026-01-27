import React from 'react';
import { Icon, Button } from '@gravity-ui/uikit';
import { cn } from '@/lib/utils';
import { Gear, Play, CirclePlus, Diamond, ArrowRotateRight, LayoutList } from '@gravity-ui/icons';
import type { FlowNode, NodeType } from '../types';

const iconMap: Record<NodeType, any> = {
    start: Play,
    action: CirclePlus,
    end: Gear,
    condition: Diamond,
    loop: ArrowRotateRight,
    group: LayoutList,
};

export interface NodeCardProps {
    node: FlowNode;
    canDrag?: boolean;
    isOverlay?: boolean;
    isPlaceholder?: boolean;
    onSettings?: () => void;
    // We removed unused props (onDelete) to keep it clean
}

export const NodeCard = ({ node, canDrag = true, isOverlay = false, isPlaceholder = false, onSettings }: NodeCardProps) => {
    const IconComponent = node.data.icon || iconMap[node.type] || CirclePlus;

    // Commercial Style: 
    // - Dark/Neutral Surface by default (via .flow-node-card)
    // - Specific colored icons/status
    // - Drag Handle for interaction

    return (
        <div
            className={cn(
                "flow-node-card", // Custom Theme Class (globals.css)

                // Layout
                "w-[260px] relative group",
                "rounded-[12px]",
                "flex items-stretch",

                // Transitions
                "transition-all duration-200 ease-out",

                // State Overrides
                isPlaceholder && "!bg-transparent !opacity-40 !border-dashed !border-zinc-400 !shadow-none !border",
                isOverlay && !isPlaceholder && "!shadow-2xl scale-105 z-50 ring-2 ring-blue-500/20"
            )}
        >
            {/* 1. Drag Handle (Left Side) */}
            {canDrag && !isOverlay && node.type !== 'start' && node.type !== 'end' && (
                <div
                    className={cn(
                        "drag-handle", // Marker class for hit-testing
                        "w-7 flex items-center justify-center cursor-grab active:cursor-grabbing",
                        "border-r border-[var(--flow-node-border)]",
                        "text-[var(--flow-node-text-secondary)] hover:text-[var(--flow-node-text-primary)] hover:bg-[var(--flow-node-border)]/50",
                        "rounded-l-[12px] transition-colors"
                    )}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" className="opacity-50 group-hover:opacity-100">
                        <path d="M8 5C8 3.89543 8.89543 3 10 3C11.1046 3 12 3.89543 12 5V19C12 20.1046 11.1046 21 10 21C8.89543 21 8 20.1046 8 19V5Z" />
                        <path d="M14 5C14 3.89543 14.8954 3 16 3C17.1046 3 18 3.89543 18 5V19C18 20.1046 17.1046 21 16 21C14.8954 21 14 20.1046 14 19V5Z" />
                    </svg>
                </div>
            )}

            {/* Content Container */}
            <div className={cn(
                "flex-1 flex items-center gap-3 py-2.5 px-3",
                isPlaceholder && "opacity-0"
            )}>

                {/* 2. Icon */}
                <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                        backgroundColor: node.type === 'start' ? 'rgba(16, 185, 129, 0.1)' :
                            node.type === 'end' ? 'rgba(244, 63, 94, 0.1)' :
                                node.type === 'condition' ? 'rgba(59, 130, 246, 0.1)' :
                                    'var(--surface-muted)',
                        color: node.type === 'start' ? '#10B981' :
                            node.type === 'end' ? '#F43F5E' :
                                node.type === 'condition' ? '#3B82F6' :
                                    'var(--flow-node-text-secondary)'
                    }}
                >
                    <Icon data={IconComponent} size={16} />
                </div>

                {/* 3. Text */}
                <div className="flex-1 min-w-0 flex flex-col justify-center mr-2">
                    <span
                        className="text-[13px] font-semibold leading-tight truncate"
                        style={{ color: 'var(--flow-node-text-primary)' }}
                    >
                        {node.data.title || "Action"}
                    </span>
                    {node.data.description && (
                        <span
                            className="text-[11px] font-medium mt-0.5 truncate"
                            style={{ color: 'var(--flow-node-text-secondary)' }}
                        >
                            {node.data.description}
                        </span>
                    )}
                </div>

                {/* 4. Settings Action (End of card) */}
                {canDrag && !isOverlay && node.type !== 'start' && node.type !== 'end' && (
                    <Button
                        view="flat"
                        size="xs"
                        className="!w-6 !h-6 !p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ color: 'var(--flow-node-text-secondary)' }}
                        onClick={(e) => {
                            e.stopPropagation();
                            onSettings?.();
                        }}
                    >
                        <Icon data={Gear} size={14} />
                    </Button>
                )}
            </div>
        </div>
    );
};
