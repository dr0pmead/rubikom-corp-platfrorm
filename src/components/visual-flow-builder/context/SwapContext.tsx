'use client';

import React, { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react';
import { getOrderedNodeIds, calculateSwapAnimations, NodeAnimation } from '../utils/reorderUtils';
import { useFlowStore } from '../store';

interface SwapContextValue {
    // Current animations for each node
    nodeOffsets: Record<string, number>;
    // Current target index for insertion
    targetIndex: number | null;
    // Ref for accessing targetIndex synchronously in event handlers
    targetIndexRef: React.MutableRefObject<number | null>;
    // Update swap preview based on pointer position
    updateSwapPreview: (draggedId: string, pointerY: number) => void;
    // Clear all animations
    clearSwapPreview: () => void;
    // Get offset for a specific node
    getNodeOffset: (nodeId: string) => number;
}

const SwapContext = createContext<SwapContextValue>({
    nodeOffsets: {},
    targetIndex: null,
    targetIndexRef: { current: null },
    updateSwapPreview: () => { },
    clearSwapPreview: () => { },
    getNodeOffset: () => 0
});

export const useSwapContext = () => useContext(SwapContext);

interface SwapProviderProps {
    children: React.ReactNode;
}

const NODE_HEIGHT = 80; // Approximate height of node + spacing

export const SwapProvider = ({ children }: SwapProviderProps) => {
    const [nodeOffsets, setNodeOffsets] = useState<Record<string, number>>({});
    const [targetIndex, setTargetIndex] = useState<number | null>(null);
    const targetIndexRef = useRef<number | null>(null);

    const nodes = useFlowStore(s => s.nodes);
    const rootId = useFlowStore(s => s.rootId);

    const updateSwapPreview = useCallback((draggedId: string, pointerY: number) => {
        // Get ordered list of nodes
        const orderedIds = getOrderedNodeIds(nodes, rootId);
        const sourceIndex = orderedIds.indexOf(draggedId);

        if (sourceIndex === -1) return;

        // Find which node the pointer is over
        let newTargetIndex = sourceIndex;

        for (let i = 0; i < orderedIds.length; i++) {
            if (orderedIds[i] === draggedId) continue;

            const el = document.querySelector(`[data-node-id="${orderedIds[i]}"]`);
            if (!el) continue;

            const rect = el.getBoundingClientRect();
            const midY = rect.top + rect.height / 2;

            if (pointerY < midY) {
                newTargetIndex = i;
                break;
            }
            newTargetIndex = i + 1;
        }

        // Clamp to valid range: 
        // - Position 0 is Start node (can't move there)
        // - Last position is End node (can't move there)
        const minIndex = 1; // After Start
        const maxIndex = orderedIds.length - 2; // Before End
        newTargetIndex = Math.max(minIndex, Math.min(newTargetIndex, maxIndex));

        // Skip if same position
        if (newTargetIndex === sourceIndex) {
            setNodeOffsets({});
            setTargetIndex(null);
            targetIndexRef.current = null;
            return;
        }

        setTargetIndex(newTargetIndex);
        targetIndexRef.current = newTargetIndex;

        // Calculate animations for all affected nodes
        const animations = calculateSwapAnimations(orderedIds, draggedId, newTargetIndex, NODE_HEIGHT);

        // Convert to offsets map
        const newOffsets: Record<string, number> = {};
        animations.forEach(anim => {
            newOffsets[anim.nodeId] = anim.offset;
        });

        setNodeOffsets(newOffsets);
    }, [nodes, rootId]);

    const clearSwapPreview = useCallback(() => {
        setNodeOffsets({});
        setTargetIndex(null);
        targetIndexRef.current = null;
    }, []);

    const getNodeOffset = useCallback((nodeId: string) => {
        return nodeOffsets[nodeId] || 0;
    }, [nodeOffsets]);

    const value = useMemo(() => ({
        nodeOffsets,
        targetIndex,
        targetIndexRef,
        updateSwapPreview,
        clearSwapPreview,
        getNodeOffset
    }), [nodeOffsets, targetIndex, updateSwapPreview, clearSwapPreview, getNodeOffset]);

    return (
        <SwapContext.Provider value={value}>
            {children}
        </SwapContext.Provider>
    );
};
