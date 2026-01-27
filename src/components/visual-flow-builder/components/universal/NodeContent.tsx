import React, { memo } from 'react';
import { cn } from '@/lib/utils';
import {
    Activity,
    GitBranch,
    PlayCircle,
    StopCircle,
    Repeat,
    Zap,
    MessageSquare,
    Link,
    CheckCircle2
} from 'lucide-react';
import { VisualNode } from '../../engine/LayoutEngine.types';

// --- CONTENT COMPONENT (Types determine content, not container) ---

export const NodeContent = memo(({ node }: { node: VisualNode }) => {
    // 1. Condition Value (Mini-pill)
    if (node.type === 'condition-value') {
        return (
            <div className="flex items-center justify-center w-full h-full px-2">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    {node.data?.label || 'Value'}
                </span>
            </div>
        );
    }

    // 2. Standard Nodes
    let Icon = Activity;
    let iconColor = "text-zinc-500";
    let bgColor = "bg-zinc-50 dark:bg-zinc-900";
    let label = node.type.toUpperCase();

    // Visual Mapping (The only place where types differ visually)
    switch (node.type) {
        case 'start':
            Icon = PlayCircle;
            iconColor = "text-emerald-600";
            bgColor = "bg-emerald-50 dark:bg-emerald-950/30";
            break;
        case 'end':
            Icon = StopCircle;
            iconColor = "text-red-500";
            bgColor = "bg-red-50 dark:bg-red-950/30";
            break;
        case 'condition':
            Icon = GitBranch;
            iconColor = "text-indigo-600";
            bgColor = "bg-indigo-50 dark:bg-indigo-950/30";
            break;
        case 'loop':
            Icon = Repeat;
            iconColor = "text-orange-600";
            bgColor = "bg-orange-50 dark:bg-orange-950/30";
            break;
        case 'action':
            Icon = Zap;
            iconColor = "text-blue-600";
            bgColor = "bg-blue-50 dark:bg-blue-950/30";
            break;
    }

    return (
        <div className="flex items-center w-full h-full px-3 gap-3">
            {/* Icon Box */}
            <div className={cn(
                "flex items-center justify-center w-8 h-8 rounded-lg",
                bgColor
            )}>
                <Icon size={16} className={iconColor} strokeWidth={2.5} />
            </div>

            {/* Text Content */}
            <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-200 leading-tight truncate">
                    {label}
                </span>
                <span className="text-[9px] text-zinc-400 font-mono truncate">
                    {node.id.split('-').pop()}
                </span>
            </div>
        </div>
    );
});

NodeContent.displayName = 'NodeContent';
