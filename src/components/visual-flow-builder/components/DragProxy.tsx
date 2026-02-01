import React from 'react';
import { motion } from 'framer-motion';
import { useFlowStore } from '../store';
import { InteractionState } from '../engine/InteractionEngine.types';
import { NodeCard } from './NodeCard';
import { useNodeCatalog } from '../store/catalog';

interface DragProxyProps {
    interactionState: InteractionState;
}

export const DragProxy = ({ interactionState }: DragProxyProps) => {
    const definitions = useNodeCatalog(s => s.definitions);

    // 1. Get Node Data
    const nodeFromStore = useFlowStore(s =>
        interactionState.mode === 'DRAGGING_NODE' && interactionState.draggedNodeId
            ? s.nodes[interactionState.draggedNodeId]
            : null
    );

    // 2. Construct Proxy Content
    let content: React.ReactNode = null;

    if (interactionState.mode === 'DRAGGING_NODE' && nodeFromStore) {
        const definition = definitions[nodeFromStore.type];
        content = (
            <div className="shadow-2xl rounded-xl">
                <NodeCard node={nodeFromStore} isOverlay={true} definition={definition} />
            </div>
        );
    }
    else if (interactionState.mode === 'DRAGGING_PALETTE' && interactionState.draggedNodeType) {
        const definition = definitions[interactionState.draggedNodeType];
        const mockNode = {
            id: 'palette-ghost',
            type: interactionState.draggedNodeType,
            data: { title: interactionState.draggedNodeType, isPreview: true }
        };
        content = (
            <div className="shadow-2xl rounded-xl">
                <NodeCard node={mockNode} isOverlay={true} definition={definition} />
            </div>
        );
    }
    else if (interactionState.mode === 'DRAGGING_SELECTION' && interactionState.selectedNodeIds) {
        // APPLE STYLE STACK
        const count = interactionState.selectedNodeIds.length;
        // Use the first 3 nodes for visual stack
        const stackIds = interactionState.selectedNodeIds.slice(0, 3).reverse();
        // Access positions
        const initialPositions = interactionState.initialNodePositions || {};

        content = (
            <div className="relative">
                {stackIds.map((id, index) => {
                    const node = useFlowStore.getState().nodes[id];
                    if (!node) return null;
                    const definition = definitions[node.type];

                    // Stack Logic
                    const stackIndex = stackIds.length - 1 - index; // 0 is top
                    const rotation = stackIndex === 0 ? 0 : stackIndex % 2 === 0 ? 3 : -3;
                    const translateY = stackIndex * 4;
                    const scale = 1 - (stackIndex * 0.05);

                    // Animation Logic (Fly-In)
                    // If we have an initial offset, start there and animate to 0 (stack center)
                    const offset = initialPositions[id] || { x: 0, y: 0 };

                    // We use Framer Motion for smooth "Fly to Stack"
                    // The Handle (stackIndex 0) usually has offset 0,0 anyway.
                    // Others have large offsets.

                    return (
                        <motion.div
                            key={id}
                            initial={{ x: offset.x, y: offset.y, rotate: 0, scale: 1 }}
                            animate={{
                                x: 0,
                                y: translateY, // Final visual offset in stack
                                rotate: rotation,
                                scale: scale
                            }}
                            transition={{
                                type: "spring",
                                stiffness: 300,
                                damping: 25,
                                mass: 0.8  // Lightweight feel
                            }}
                            className="absolute top-0 left-0 shadow-2xl rounded-xl border border-zinc-200 dark:border-zinc-700 bg-surface overflow-hidden w-[260px]"
                            style={{
                                zIndex: 10 - stackIndex,
                                transformOrigin: 'bottom center'
                            }}
                        >
                            <NodeCard node={node} isOverlay={true} definition={definition} />
                        </motion.div>
                    );
                })}

                {/* COUNT BADGE */}
                <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1, type: "spring" }}
                    className="absolute -top-3 -right-3 z-50 bg-blue-600 text-white font-bold text-sm px-2.5 py-1 rounded-full shadow-md border-2 border-white dark:border-zinc-900 min-w-[28px] text-center"
                >
                    {count}
                </motion.div>
            </div>
        );
    }

    if (!content) return null;

    // 3. Position Logic
    const { screenPointer, dragOffset } = interactionState;

    if (!screenPointer) return null;

    // Fixed Positioning (Screen Space)
    const rawX = screenPointer.x - (dragOffset?.x || 0);
    const rawY = screenPointer.y - (dragOffset?.y || 0);

    const posX = Number.isFinite(rawX) ? rawX : 0;
    const posY = Number.isFinite(rawY) ? rawY : 0;

    const style: React.CSSProperties = {
        position: 'fixed',
        left: posX,
        top: posY,
        pointerEvents: 'none',
        zIndex: 9999, // Super High Z-Index
        width: 280, // Approximate width of a card
        transform: !dragOffset ? 'translate(-50%, -50%)' : 'none',
    };

    return (
        <div style={style} className="drag-proxy-layer">
            {content}
        </div>
    );
};
