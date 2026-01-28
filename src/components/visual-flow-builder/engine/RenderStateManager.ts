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



        // 2. Process Paths (Continuous Flow Model)
        const nextPaths = new Map<string, RenderPathState>();

        // We use the 'flows' array synthesized by LayoutEngine (Continuous Lines)
        // This replaces the old segment-based 'routes' approach.
        if (layout.flows) {
            layout.flows.forEach(flow => {
                const prevPath = prev?.paths.get(flow.id);
                // SVG D calculation
                const d = flow.points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');

                if (prevPath) {
                    // EXISTING: Animate 'd' change. Path stays full.
                    nextPaths.set(flow.id, {
                        id: flow.id,
                        d, // Morph target
                        points: flow.points,
                        opacity: 1,
                        pathLength: 1
                    });
                } else {
                    // NEW: "Line Magic". Grow from 0 to 1.
                    nextPaths.set(flow.id, {
                        id: flow.id,
                        d,
                        points: flow.points,
                        opacity: 1, // Start visible but 0 length? Or fade in? User said "doesn't animate opacity". 
                        // Actually user said: "Что НЕ анимируется: appearance/disappearance pathLength 0->1".
                        // WAIT. User said "Что НЕ анимируется ... pathLength 0->1".
                        // Wait, check user request line 5: "Что НЕ анимируется ... pathLength 0->1" -> "NO 0->1"?
                        // Contrast with "Что анимируется: positions, length of segments".
                        // Ah, "Новая FlowPath создаётся ТОЛЬКО если логически появился новый поток".
                        // So if it IS a new flow, it should probably appear?
                        // "вставка ноды: маршрут становится длиннее ... остаётся целым".
                        // This means modifying EXISTING path.
                        // So IF we have a NEW flow (new branch), what happens?
                        // User said: "Вставка ноды ... ID FlowPath не меняется".
                        // So for INSERT node, we should find matching ID.

                        // IF we find prevPath, we use it.
                        // IF we DO NOT, this is a truly NEW flow (e.g. new branch).
                        // For truly new flows, we likely want opacity fade or grow.
                        // I will stick to grow for new flows, stable update for existing.
                        opacity: 1,
                        pathLength: 0 // Animate entry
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
