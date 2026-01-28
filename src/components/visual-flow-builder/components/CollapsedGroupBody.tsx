import React from 'react';
import { useFlowStore } from '../store';
import { cn } from '@/lib/utils';

interface CollapsedGroupBodyProps {
    nodeId: string;
}

export const CollapsedGroupBody = ({ nodeId }: CollapsedGroupBodyProps) => {
    return (
        <div
            className={cn(
                "absolute", // Absolute positioning to avoid layout shift
                "top-[32px]", // Tucked behind header (64px - 24px tuck)
                "left-1/2 -translate-x-1/2", // Centered horizontally relative to parent
                "pt-8", // Push text down to be visible
                "pb-3",
                "w-[280px]", // Wide "Branch Mimic" Width
                "rounded-[8px]", // Larger radius for outer loop feel
                "border-[2px] border-dashed",
                "border-[var(--flow-line-color)]", // Exact match to SvgRoutes
                "text-[11px]",
                "text-slate-400 dark:text-slate-500",
                "text-center",
                "cursor-pointer",
                "hover:border-slate-400 dark:hover:border-slate-300",
                "hover:text-slate-600 dark:hover:text-slate-300",
                "transition-colors",
                "z-0" // Lower Layer
            )}
            onClick={(e) => {
                e.stopPropagation();
                useFlowStore.getState().toggleCollapse(nodeId);
            }}
            onPointerDown={(e) => e.stopPropagation()} // Stop drag/focus leak
        >
            Нажмите, чтобы развернуть
        </div>
    );
};
