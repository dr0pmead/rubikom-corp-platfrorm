import React from 'react';
import { useFlowStore } from '../store';
import { InteractionState } from '../engine/InteractionEngine.types';
import { NodeCard } from './NodeCard';

interface DragProxyProps {
    interactionState: InteractionState;
}

export const DragProxy = ({ interactionState }: DragProxyProps) => {

    // 1. Get Node Data
    const nodeFromStore = useFlowStore(s =>
        interactionState.mode === 'DRAGGING_NODE' && interactionState.draggedNodeId
            ? s.nodes[interactionState.draggedNodeId]
            : null
    );

    // 2. Construct Proxy Node
    let proxyNode: any = null;

    if (interactionState.mode === 'DRAGGING_NODE' && nodeFromStore) {
        proxyNode = nodeFromStore;
    } else if (interactionState.mode === 'DRAGGING_PALETTE' && interactionState.draggedNodeType) {
        // Mock node for palette drag
        proxyNode = {
            id: 'palette-ghost',
            type: interactionState.draggedNodeType,
            data: { title: interactionState.draggedNodeType, isPreview: true }
        };
    }

    if (!proxyNode) return null;

    // 3. Position Logic
    const { screenPointer, dragOffset } = interactionState;

    if (!screenPointer) return null;

    // Fixed Positioning (Screen Space)
    // If we have a dragOffset, use it (top-left aligned with offset)
    // If no dragOffset (palette), center on cursor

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
        // Optional: Add drag shadow/opacity
        opacity: 0.9,
        scale: 1.05
    };

    return (
        <div style={style} className="drag-proxy-layer">
            <div className="shadow-2xl rounded-xl">
                <NodeCard node={proxyNode} isOverlay={true} />
            </div>
        </div>
    );
};
