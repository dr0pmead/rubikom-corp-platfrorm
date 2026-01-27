import { useRef, useMemo } from 'react';
import { LayoutResult } from '../engine/LayoutEngine.types';
import { RenderState, RenderContext } from '../engine/RenderState.types';
import { RenderStateManager } from '../engine/RenderStateManager';

export const useRenderState = (layout: LayoutResult) => {
    // We persist the previous state to know "where we came from"
    const prevStateRef = useRef<RenderState | null>(null);

    // We compute the current state based on Prev + New Layout
    const renderState = useMemo(() => {
        // 1. Determine Context (Heuristics for now)
        // Ideally, the interaction engine tells us "I just added Node X".
        // But we can infer it by diffing.

        const context: RenderContext = { type: 'move' }; // Default to 'move' (layout update)

        if (prevStateRef.current) {
            // Check for new nodes
            const prevIds = new Set(prevStateRef.current.nodes.keys());
            const newNodes = layout.visualNodes.filter(n => !prevIds.has(n.id));

            if (newNodes.length > 0) {
                // Found insertion
                context.type = 'insert';
                context.insertedNodeId = newNodes[0].id; // Handle first one primarily
            }

            // Check for removed nodes
            const currentIds = new Set(layout.visualNodes.map(n => n.id));
            const removedIds = Array.from(prevIds).filter(id => !currentIds.has(id));

            if (removedIds.length > 0) {
                context.type = 'remove';
                context.removedNodeId = removedIds[0];
            }
        } else {
            context.type = 'init';
        }

        // 2. Compute
        const nextState = RenderStateManager.compute(
            prevStateRef.current,
            layout,
            context
        );

        // 3. Update Ref for next time
        prevStateRef.current = nextState;

        return nextState;
    }, [layout]);

    return renderState;
};
