'use client';

import { useEffect, useRef } from 'react';
import { useDragContext } from '../context/DragContext';
import { useSwapContext } from '../context/SwapContext';
import { useFlowStore } from '../store';

/**
 * Hook that handles applying reorder when canvas drag ends
 * Must be used inside SwapProvider
 */
export const useReorderOnDrop = () => {
    const { isDragging, draggedNodeId, dragOrigin } = useDragContext();
    const { targetIndexRef, clearSwapPreview } = useSwapContext();
    const reorderNode = useFlowStore(s => s.reorderNode);

    // Store previous values to detect when drag ends
    const prevDraggingRef = useRef(false);
    const prevNodeIdRef = useRef<string | null>(null);
    const prevOriginRef = useRef<string | null>(null);

    useEffect(() => {
        // Detect transition from dragging to not dragging
        const wasDragging = prevDraggingRef.current;
        const wasCanvasDrag = prevOriginRef.current === 'canvas';
        const previousNodeId = prevNodeIdRef.current;

        // Update refs for next render
        prevDraggingRef.current = isDragging;
        prevNodeIdRef.current = draggedNodeId;
        prevOriginRef.current = dragOrigin;

        // When drag ends (was dragging, now not)
        if (wasDragging && !isDragging) {
            if (wasCanvasDrag && previousNodeId) {
                const targetIdx = targetIndexRef.current;
                console.log('🎯 useReorderOnDrop: Drag Ended', { previousNodeId, targetIdx });

                if (targetIdx !== null) {
                    console.log('✅ Applying swap:', previousNodeId, 'to index', targetIdx);
                    reorderNode(previousNodeId, targetIdx);
                }
            }

            // Always clear preview when ANY drag ends
            clearSwapPreview();
        }
    }, [isDragging, draggedNodeId, dragOrigin, targetIndexRef, clearSwapPreview, reorderNode]);

    return null;
};
