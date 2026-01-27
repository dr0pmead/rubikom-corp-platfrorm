import { LayoutResult, VisualNode, LayoutRoute, LayoutBus } from './LayoutEngine.types';
import { RenderState, RenderContext, RenderNodeState, RenderEdgeState, Vec2 } from './RenderState.types';

export class RenderStateManager {

    static compute(
        prev: RenderState | null,
        layout: LayoutResult,
        context: RenderContext
    ): RenderState {
        const nextNodes = new Map<string, RenderNodeState>();
        const nextEdges = new Map<string, RenderEdgeState>();

        // 1. Process Nodes
        // Rule: N-INSERT (Materialization)
        // New nodes: pos = layout, prev = layout, next = layout. Phase = entering.
        // Existing nodes: prev = old.next, next = layout. Phase = moving.

        layout.visualNodes.forEach(vn => {
            const prevNode = prev?.nodes.get(vn.id);

            // GROUP ANIMATION RULE: Internal nodes (labels) do NOT animate.
            // Currently detecting via type 'condition-value'.
            const isInternal = vn.type === 'condition-value';
            const shouldAnimate = !isInternal;

            let newState: RenderNodeState;

            if (prevNode) {
                // EXISTING
                const isMoving = prevNode.next.x !== vn.x || prevNode.next.y !== vn.y;

                newState = {
                    ...prevNode,
                    prev: prevNode.next, // Start from where it was going (Continuity)
                    next: { x: vn.x, y: vn.y },
                    layoutPos: { x: vn.x, y: vn.y },
                    phase: isMoving ? 'moving' : 'idle',
                    width: vn.width,
                    height: vn.height,
                    type: vn.type,
                    data: vn.data,
                    animate: shouldAnimate
                };
            } else {
                // NEW (Materialization)
                // "Simple rule: pos = layout. No movement."
                newState = {
                    id: vn.id,
                    layoutId: vn.layoutId,
                    layoutPos: { x: vn.x, y: vn.y },
                    prev: { x: vn.x, y: vn.y }, // No movement
                    next: { x: vn.x, y: vn.y },
                    phase: 'entering',
                    width: vn.width,
                    height: vn.height,
                    type: vn.type,
                    data: vn.data,
                    animate: shouldAnimate
                };
            }
            nextNodes.set(vn.id, newState);
        });

        // 2. Process Paths (Consumed from Layout Engine)
        const nextPaths = new Map<string, RenderPathState>();

        if (layout.flows) {
            layout.flows.forEach(flow => {
                const prevPath = prev?.paths.get(flow.id);
                // SVG D
                const d = flow.points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');

                if (prevPath) {
                    // Existing Path - Update Geometry
                    nextPaths.set(flow.id, {
                        id: flow.id,
                        d, // New Geometry
                        points: flow.points,
                        opacity: 1
                    });
                } else {
                    // New Path (New Branch) - Fade In
                    nextPaths.set(flow.id, {
                        id: flow.id,
                        d,
                        points: flow.points,
                        opacity: 0 // Will animate to 1 in Renderer
                    });
                }
            });
        }

        return {
            nodes: nextNodes,
            edges: nextEdges, // Keep existing edges for now (fallback/buses)
            paths: nextPaths
        };
    }
}
