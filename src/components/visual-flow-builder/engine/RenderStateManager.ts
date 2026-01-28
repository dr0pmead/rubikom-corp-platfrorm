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
                // SVG D calculation with Rounded Corners
                const d = getRoundedPath(flow.points, 16);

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
                        pathLength: 1 // Target is full length (VisualRenderer handles 0->1 entry)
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

// --- HELPER: ROUNDED CORNERS ---
const getRoundedPath = (points: { x: number; y: number }[], radius: number = 16): string => {
    if (!points || points.length < 2) return '';

    let d = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length - 1; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const next = points[i + 1];

        // Vectors
        const v1 = { x: curr.x - prev.x, y: curr.y - prev.y };
        const v2 = { x: next.x - curr.x, y: next.y - curr.y };

        // Lengths
        const l1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
        const l2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

        // Clamped Radius (Prevent overlapping arcs on short segments)
        // We use min(radius, half-length) to be safe
        const r = Math.min(radius, l1 / 2, l2 / 2);

        if (r < 1) {
            // Segment too short for rounding, just behave like sharp corner
            d += ` L ${curr.x} ${curr.y}`;
            continue;
        }

        // 1. Line to Start of Arc
        // Start is r distance BACK from curr along v1
        const startArcX = curr.x - (v1.x / l1) * r;
        const startArcY = curr.y - (v1.y / l1) * r;

        // 2. End of Arc
        // End is r distance FORWARD from curr along v2
        const endArcX = curr.x + (v2.x / l2) * r;
        const endArcY = curr.y + (v2.y / l2) * r;

        d += ` L ${startArcX} ${startArcY}`;

        // 3. Curve (Quadratic Bezier: Control Point is the corner 'curr')
        d += ` Q ${curr.x} ${curr.y} ${endArcX} ${endArcY}`;
    }

    // Final point
    const last = points[points.length - 1];
    d += ` L ${last.x} ${last.y}`;

    return d;
};
