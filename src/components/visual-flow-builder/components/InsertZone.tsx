
import React from 'react';
import { Icon } from '@gravity-ui/uikit';
import { Plus } from '@gravity-ui/icons';
import { useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { useFlowStore } from '../store';

interface InsertZoneProps {
    afterNodeId: string;
}

export const InsertZone = ({ afterNodeId }: InsertZoneProps) => {
    const { setNodeRef, isOver } = useDroppable({
        id: `insert-zone-${afterNodeId}`,
        data: { afterNodeId }
    });

    return (
        <div
            ref={setNodeRef}
            className={cn(
                "relative h-12 w-full flex items-center justify-center group transition-all duration-200",
                isOver && "h-20"
            )}
        >
            {/* Vertical Connection Line */}
            <div className="absolute top-0 bottom-0 w-0.5 bg-zinc-200 dark:bg-zinc-700 -z-10" />

            {/* Insert Button Container */}
            <div className="relative z-10">
                {/* Clickable Insert Button */}
                <button
                    className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 pointer-events-auto",
                        "bg-white dark:bg-zinc-800",
                        "border border-zinc-200 dark:border-zinc-700",
                        "hover:w-8 hover:h-8",
                        "hover:bg-zinc-50 dark:hover:bg-zinc-700",
                        "hover:border-zinc-400 dark:hover:border-zinc-600",
                        isOver && "w-10 h-10 bg-brand-red/20 dark:bg-brand-red/30 border-brand-red dark:border-brand-red scale-110"
                    )}
                    onClick={(e) => {
                        e.stopPropagation();
                        console.log('Insert after', afterNodeId);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <Icon
                        data={Plus}
                        className={cn(
                            "text-zinc-400 dark:text-zinc-500 transition-colors",
                            isOver && "text-brand-red dark:text-brand-red"
                        )}
                        size={12}
                    />
                </button>
            </div>
        </div>
    );
};
