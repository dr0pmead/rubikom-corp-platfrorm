import React, { memo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FlowNode } from '../types';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { NodeCard } from './NodeCard';
import { useFlowStore } from '../store';
import { useDragContext } from '../context/DragContext';
import { useSwapContext } from '../context/SwapContext';

interface ProcessNodeProps {
    node: FlowNode;
}

/**
 * ProcessNode - Wrapper component that handles drag logic and animations
 * Uses SwapContext for cascade swap animations
 */
export const ProcessNode = memo(({ node }: ProcessNodeProps) => {
    const clearIsNew = useFlowStore(s => s.clearIsNew);
    const { isDragging: isGlobalDragging, draggedNodeId } = useDragContext();
    const { getNodeOffset } = useSwapContext();

    // Disable dragging for start and end nodes
    const canDrag = node.type !== 'start' && node.type !== 'end';

    const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({
        id: node.id,
        disabled: !canDrag,
        data: {
            origin: 'canvas',
            type: node.type,
            title: node.data.title,
            icon: node.data.icon,
            nodeData: node
        }
    });

    // Droppable для swap - можно бросить другую ноду на эту
    const { setNodeRef: setDropRef, isOver } = useDroppable({
        id: `node-drop-${node.id}`,
        data: {
            targetNodeId: node.id,
            type: 'node-swap'
        },
        disabled: isDragging
    });

    // Объединяем refs
    const setNodeRef = (el: HTMLElement | null) => {
        setDragRef(el);
        setDropRef(el);
    };

    const isNew = node.data.isNew;

    // Сбрасываем isNew после анимации появления
    useEffect(() => {
        if (isNew) {
            const timer = setTimeout(() => {
                clearIsNew(node.id);
            }, 400);
            return () => clearTimeout(timer);
        }
    }, [isNew, node.id, clearIsNew]);

    // Локальный стейт для приземления
    const [isLanding, setIsLanding] = React.useState(false);

    useEffect(() => {
        if (!isDragging && isLanding) {
            const timer = setTimeout(() => setIsLanding(false), 550);
            return () => clearTimeout(timer);
        }
        if (isDragging) {
            setIsLanding(true);
        }
    }, [isDragging]);

    // Реальная нода скрыта, если её тащат ИЛИ она "садится"
    const isHidden = isDragging || isLanding;

    // CASCADE SWAP: Получаем offset из SwapContext
    // Все ноды между source и target получат смещение
    const swapOffset = isGlobalDragging && draggedNodeId !== node.id
        ? getNodeOffset(node.id)
        : 0;

    return (
        <motion.div
            layoutId={node.id}
            layout
            initial={isNew ? { scale: 0.8, opacity: 0 } : false}
            animate={{
                scale: 1,
                opacity: 1,
                y: swapOffset // Cascade swap animation from context
            }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{
                type: "spring",
                stiffness: 500,
                damping: 30,
                y: { type: "spring", stiffness: 400, damping: 25 } // Faster for swap
            }}
            className="relative z-10 group touch-none flow-node-entity"
            data-node-id={node.id}
        >
            <div
                ref={setNodeRef}
                {...listeners}
                {...attributes}
                className="relative"
            >
                <NodeCard
                    node={node}
                    canDrag={canDrag}
                    isPlaceholder={isHidden}
                />
            </div>
        </motion.div>
    );
});

ProcessNode.displayName = 'ProcessNode';
