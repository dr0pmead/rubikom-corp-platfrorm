import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FlowNode } from '../types';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useFlowStore } from '../store';
import { useDragContext } from '../context/DragContext';
import { Icon, Text } from '@gravity-ui/uikit';
import { ChevronDown, ChevronRight, LayoutList } from '@gravity-ui/icons';
import { cn } from '@/lib/utils';
import { ProcessNode } from './ProcessNode';
import { InsertZone } from './InsertZone';

interface GroupNodeProps {
    node: FlowNode;
}

/**
 * GroupNode - Collapsible container for nested nodes (Bitrix24 style)
 * No fixed width - expands to fit content (for branching conditions)
 */
export const GroupNode = memo(({ node }: GroupNodeProps) => {
    const toggleGroupCollapse = useFlowStore(s => s.toggleGroupCollapse);
    const nodes = useFlowStore(s => s.nodes);
    const { isDragging: isGlobalDragging, draggedNodeId } = useDragContext();

    const isCollapsed = node.data.isCollapsed ?? false;
    const childrenIds = node.children || [];

    // Draggable для перетаскивания группы
    const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({
        id: node.id,
        data: {
            origin: 'canvas',
            type: 'group',
            title: node.data.title,
            nodeData: node
        }
    });

    // Droppable для добавления нод в группу (drag-to-merge)
    const { setNodeRef: setDropRef, isOver } = useDroppable({
        id: `group-drop-${node.id}`,
        data: {
            targetGroupId: node.id,
            type: 'group-merge'
        },
        disabled: isDragging
    });

    const setNodeRef = (el: HTMLElement | null) => {
        setDragRef(el);
        setDropRef(el);
    };

    const handleToggleCollapse = (e: React.MouseEvent) => {
        e.stopPropagation();
        toggleGroupCollapse(node.id);
    };

    return (
        <motion.div
            layoutId={node.id}
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{
                opacity: 1,
                scale: 1,
            }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="relative z-10 group touch-none"
            data-node-id={node.id}
        >
            <div
                ref={setNodeRef}
                {...listeners}
                {...attributes}
                className={cn(
                    // Минимальная ширина как у NodeCard, но растягивается под контент
                    "relative min-w-[320px] rounded-xl border-2 border-dashed transition-all duration-200",
                    "bg-zinc-50/50 dark:bg-zinc-900/50",
                    isOver
                        ? "border-brand-red bg-brand-red/5 ring-2 ring-brand-red/20"
                        : "border-zinc-300 dark:border-zinc-700",
                    isDragging && "opacity-50"
                )}
            >
                {/* Group Header */}
                <div
                    className={cn(
                        "flex items-center gap-2 px-4 py-3 cursor-pointer select-none",
                        "border-b border-dashed border-zinc-200 dark:border-zinc-700",
                        "hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50 transition-colors"
                    )}
                    onClick={handleToggleCollapse}
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    {/* Collapse Toggle */}
                    <button className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors">
                        <Icon
                            data={isCollapsed ? ChevronRight : ChevronDown}
                            size={16}
                        />
                    </button>

                    {/* Group Icon */}
                    <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                        <Icon data={LayoutList} size={14} className="text-amber-600 dark:text-amber-400" />
                    </div>

                    {/* Title */}
                    <Text className="font-medium text-sm flex-1 whitespace-nowrap">
                        {node.data.title || 'Блок действий'}
                    </Text>

                    {/* Child count badge */}
                    {childrenIds.length > 0 && (
                        <span className="text-xs text-zinc-400 bg-zinc-200 dark:bg-zinc-700 px-2 py-0.5 rounded-full">
                            {childrenIds.length}
                        </span>
                    )}
                </div>

                {/* Collapsible Content */}
                <AnimatePresence initial={false}>
                    {!isCollapsed && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                        >
                            <div className="p-4 flex flex-col items-center gap-0">
                                {childrenIds.length === 0 ? (
                                    <div className="py-6 px-8 text-center text-zinc-400 text-sm border-2 border-dashed border-zinc-200 dark:border-zinc-700 rounded-lg">
                                        Перетащите действия сюда
                                    </div>
                                ) : (
                                    childrenIds.map((childId, index) => {
                                        const childNode = nodes[childId];
                                        if (!childNode) return null;
                                        return (
                                            <React.Fragment key={childId}>
                                                <ProcessNode node={childNode} />
                                                {index < childrenIds.length - 1 && (
                                                    <InsertZone afterNodeId={childId} />
                                                )}
                                            </React.Fragment>
                                        );
                                    })
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Collapsed hint */}
                {isCollapsed && (
                    <div className="px-4 py-2 text-xs text-zinc-400 italic">
                        Нажмите, чтобы развернуть
                    </div>
                )}
            </div>
        </motion.div>
    );
});

GroupNode.displayName = 'GroupNode';
