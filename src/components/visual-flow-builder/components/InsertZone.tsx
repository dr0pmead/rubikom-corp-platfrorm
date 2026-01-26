import React from 'react';
import { Icon } from '@gravity-ui/uikit';
import { Plus } from '@gravity-ui/icons';
import { useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { useDragContext } from '../context/DragContext';
import { motion, AnimatePresence } from 'framer-motion';

interface InsertZoneProps {
    afterNodeId: string;
}

export const InsertZone = ({ afterNodeId }: InsertZoneProps) => {
    const { isDragging, dragOrigin } = useDragContext();

    const { setNodeRef, isOver } = useDroppable({
        id: `insert-zone-${afterNodeId}`,
        data: { afterNodeId }
    });

    // Показываем зону только для sidebar drag (добавление новой ноды)
    // При canvas drag (перемещение) скрываем
    const showInsertZone = !isDragging || dragOrigin === 'sidebar';

    return (
        <div
            ref={setNodeRef}
            className={cn(
                // Ширина совпадает с NodeCard (320px), центрируем flex
                "relative w-[320px] flex items-center justify-center transition-all duration-200",
                // Высота зависит от состояния
                isOver ? "h-20" : "h-12"
            )}
        >
            {/* Vertical Connection Line - всегда видна */}
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-zinc-200 dark:bg-zinc-700 -z-10" />

            {/* Insert Button - скрывается при canvas drag */}
            <AnimatePresence>
                {showInsertZone && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.15 }}
                        className="relative z-10"
                    >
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
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
