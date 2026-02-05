import {
    FlowNode,
    LayoutConfig,
    DEFAULT_CONFIG,
    LayoutAnchor,
    LayoutRoute,
    LayoutBus,
    VisualNode,
    LayoutResult
} from './LayoutEngine.types';
import { measureStructure, MeasureCache } from './LayoutEngine.measure';
import { getNodePorts } from '../manifest/NodeManifest';
import {
    createAnchor,
    createBus,
    createRoute,
    createVisualNode,
    distributeBranches
} from './LayoutPrimitives';

type NodeMap = Record<string, FlowNode>;

// Export Context for Primitives
export interface LayoutContext {
    nodes: NodeMap;
    config: LayoutConfig;
    anchors: LayoutAnchor[];
    routes: LayoutRoute[];
    buses: LayoutBus[];
    visualNodes: VisualNode[];
    measureCache: MeasureCache;
}

/**
 * STRICT LAYOUT ENGINE V3
 * Invariants:
 * - Layout uses ONLY anchors and config.
 * - Visual sizes never affect geometry.
 * - All Y positions are monotonically increasing.
 * - Branch distribution is symmetric.
 */
const layoutNodeRecursive = (
    nodeId: string | undefined,
    inputAnchor: LayoutAnchor,
    ctx: LayoutContext,
    visited: Set<string> = new Set() // Cycle Detection
): LayoutAnchor | undefined => {

    if (!nodeId || !ctx.nodes[nodeId]) {
        return inputAnchor;
    }

    // CYCLE DETECTED!
    if (visited.has(nodeId)) {
        console.warn(`Cycle detected in layout pass at node ${nodeId}`);
        return undefined;
    }
    visited.add(nodeId);

    const node = ctx.nodes[nodeId];
    const nodeDims = ctx.measureCache[nodeId];

    // 1. ANCHOR: Node Position
    const nodeX = inputAnchor.x;
    const nodeY = inputAnchor.y;
    const nodeBottomY = nodeY + ctx.config.NODE_HEIGHT;

    // MANIFEST VALIDATION (Concept)
    const ports = getNodePorts(node.type);
    // In a full implementation, we would loop ports.inputs and create anchors if they didn't exist,
    // but here we are GIVEN the input anchor from the parent.
    // We assume the input anchor aligns with ports.inputs[0].

    // 2. VISUAL: Create Node
    createVisualNode(ctx, node.id, node.id, inputAnchor.id, node.type as any,
        nodeX - ctx.config.NODE_WIDTH / 2, nodeY, node.data);

    // --- LOGIC SWITCH ---

    // 2.5 COLLAPSED STATE (Visual Short-Circuit)
    if (node.data.isCollapsed && node.data.isCollapsed === true) {
        // Render Mode: "group-collapsed"
        // The NodeCard will render the "Collapsed Body" (Stub + Hint) below itself.
        // We just need to reserve the vertical space so the NEXT node starts below it.

        const collapsedBodyHeight = 32; // Sync with top-[32px]: Visual Bottom ~96px - Header 64px = 32px

        // The Layout Engine assumes the NodeCard is at [nodeY, nodeBottomY].
        // But visually it extends by 'collapsedBodyHeight'.
        // So the "Virtual Exiting Point" is lower.

        const exitY = nodeBottomY + collapsedBodyHeight;

        // Next Anchor (after collapsed body)
        // We add standard GAP_VERTICAL after the body.
        const nextY = exitY + ctx.config.GAP_VERTICAL;

        // No Visual Node created for placeholder! (NodeCard handles it)

        // 1. Create Route from Body End -> Next Node Start
        createRoute(ctx, `link-collapsed-${node.id}`, 'straight', [{ x: nodeX, y: exitY }, { x: nodeX, y: nextY }]);

        // 2. Create Interactive Slot (Mid-point of gap)
        const slotY = exitY + (ctx.config.GAP_VERTICAL / 2);
        createAnchor(ctx, `slot-${node.id}`, 'slot', nodeX, slotY, node.id, 'linear-next', {
            parentNodeId: node.id,
            containerType: 'main',
            isInteractive: true
        });

        const nextLayoutAnchor = createAnchor(ctx, `layout-collapsed-${node.id}`, 'virtual' as any, nodeX, nextY);

        if (node.next) {
            return layoutNodeRecursive(node.next, nextLayoutAnchor, ctx, new Set(visited));
        }
        return nextLayoutAnchor;
    }

        if (node.branches && node.branches.length > 0) {
            // --- CONDITION/SWITCH LOGIC ---

            // Distribute Branches
            const branchWidths = (nodeDims?.branchWidths && nodeDims.branchWidths.length > 0)
                ? nodeDims.branchWidths.map((w) => Number.isFinite(w) ? w : ctx.config.NODE_WIDTH)
                : node.branches.map(() => ctx.config.NODE_WIDTH);
            const dist = distributeBranches(nodeX, branchWidths, ctx);

        // CONFIG: Adaptive Layout (Hybrid for 2+ branches)
        const useSideExits = node.branches.length >= 2;

        // Determine Vertical Levels
        const bottomOfParent = nodeY + ctx.config.NODE_HEIGHT;
        let busY: number;
        let valueTopY: number;

        if (useSideExits) {
            // Side Exit: "Bus" is effectively the horizontal line at Node Center Y
            // But for vertical placement of children, we match the standard spacing
            const standardBusY = bottomOfParent + ctx.config.BUS_OFFSET_Y;
            valueTopY = standardBusY + ctx.config.VALUE_OFFSET_Y;

            // We do NOT create a visual Bus entity for Side Exits
        } else {
            // Standard Bottom Exit
            busY = bottomOfParent + ctx.config.BUS_OFFSET_Y;
            valueTopY = busY + ctx.config.VALUE_OFFSET_Y;

            // Visual Bus
            createBus(ctx, `bus-${node.id}`, busY, dist.minX, dist.maxX);
        }

        const branchResultAnchors: LayoutAnchor[] = [];

        node.branches.forEach((branch, i) => {
            const centerX = dist.branchCenters[i] ?? nodeX;

            // 5. Connect Parent -> Branch
            let dropStartY = busY; // Default/Fallback

            if (useSideExits) {
                // ADAPTIVE HYBRID ROUTING (Geometric)
                const halfWidth = ctx.config.NODE_WIDTH / 2;
                const nodeLeft = nodeX - halfWidth;
                const nodeRight = nodeX + halfWidth;

                // Threshold: strictly outside node bounds
                const isStrictlyLeft = centerX <= nodeLeft;
                const isStrictlyRight = centerX >= nodeRight;

                if (isStrictlyLeft) {
                    // LEFT BRANCH (Left Side Exit)
                    const exitX = nodeLeft;
                    const exitY = nodeY + ctx.config.NODE_HEIGHT / 2;
                    dropStartY = exitY;

                    createRoute(ctx, `flow-leg-${node.id}-${i}`, 'elbow', [
                        { x: exitX, y: exitY },              // 1. Exit Left
                        { x: centerX, y: exitY },            // 2. Horizontal to Column
                        { x: centerX, y: valueTopY }         // 3. Drop to Badge
                    ]);
                } else if (isStrictlyRight) {
                    // RIGHT BRANCH (Right Side Exit)
                    const exitX = nodeRight;
                    const exitY = nodeY + ctx.config.NODE_HEIGHT / 2;
                    dropStartY = exitY;

                    createRoute(ctx, `flow-leg-${node.id}-${i}`, 'elbow', [
                        { x: exitX, y: exitY },              // 1. Exit Right
                        { x: centerX, y: exitY },            // 2. Horizontal to Column
                        { x: centerX, y: valueTopY }         // 3. Drop to Badge
                    ]);
                } else {
                    // CENTER/UNDER BRANCHES (Bottom Center Exit)
                    const turnY = bottomOfParent + ctx.config.BUS_OFFSET_Y;
                    dropStartY = turnY;

                    createRoute(ctx, `flow-leg-${node.id}-${i}`, 'elbow', [
                        { x: nodeX, y: nodeBottomY },        // 1. Bottom Center (Start)
                        { x: nodeX, y: turnY },              // 2. Drop to Turn Level
                        { x: centerX, y: turnY },            // 3. Horizontal Adjust
                        { x: centerX, y: valueTopY }         // 4. Drop to Badge
                    ]);
                }
            } else {
                // STANDARD BOTTOM-BUS ROUTING
                dropStartY = busY;
                createRoute(ctx, `flow-leg-${node.id}-${i}`, 'elbow', [
                    { x: nodeX, y: nodeBottomY },      // 1. Start at Parent Output
                    { x: nodeX, y: busY },             // 2. Drop to Bus Level
                    { x: centerX, y: busY },           // 3. Travel Horizontally to Branch
                    { x: centerX, y: valueTopY }       // 4. Drop to Badge Top
                ]);
            }

            const valueAnchor = createAnchor(ctx, `val-anchor-${node.id}-${i}`, 'value-anchor', centerX, valueTopY);

            // Visual: Delete Button (Uniform Alignment)
            // Force all buttons to be on the same horizontal level (Bus Level + offset)
            const btnSize = 14;
            const commonBusY = bottomOfParent + 12;
            const deleteBtnY = commonBusY + 2; // Raised higher to provide breathing room for value badge
            const deleteId = `branch-del-${node.id}-${i}`;
            createVisualNode(ctx, deleteId, deleteId, valueAnchor.id, 'branch-delete',
                centerX - (btnSize / 2), deleteBtnY, { branchIndex: i, branchId: branch.id, parentNodeId: node.id },
                btnSize, btnSize);

            // Visual: Badge
            const uniqueId = `val-node-${node.id}-${i}`;
            createVisualNode(ctx, uniqueId, uniqueId, valueAnchor.id, 'condition-value',
                centerX - ctx.config.VALUE_NODE_WIDTH / 2, valueTopY, { label: branch.label, parentNodeId: node.id, branchId: branch.id },
                ctx.config.VALUE_NODE_WIDTH, ctx.config.VALUE_NODE_HEIGHT);

            // Level 4: Content Start (Strict Gap)
            // Ensure gap starts AFTER the badge
            const badgeBottomY = valueTopY + ctx.config.VALUE_NODE_HEIGHT;
            const contentStartY = badgeBottomY + 40; // Hardcoded safety margin
            createRoute(ctx, `val-to-content-${node.id}-${i}`, 'straight', [
                { x: centerX, y: badgeBottomY },
                { x: centerX, y: contentStartY }
            ]);

            const branchStartAnchor = createAnchor(ctx, `branch-start-${node.id}-${i}`, 'branch-start', centerX, contentStartY, node.id, 'branch-start', { branchIndex: i, branchId: branch.id });


            // Recurse
            let endAnchor: LayoutAnchor | undefined;
            if (branch.rootNodeId) {
                endAnchor = layoutNodeRecursive(branch.rootNodeId, branchStartAnchor, ctx, new Set(visited));
            } else {
                // Empty Branch -> Place Slot (Strict Meta)
                // Use undefined for parentNodeId to signify this slot starts a branch
                // Actually parentNodeId IS node.id because it's the owner of the branch
                createAnchor(ctx, `slot-branch-${node.id}-${i}`, 'slot', centerX, contentStartY, node.id, 'branch-start', {
                    parentNodeId: node.id,
                    containerType: 'branch',
                    branchId: branch.id,
                    index: 0,
                    isInteractive: true
                });

                // The branch start itself acts as the input, but the slot marks the interaction point
                endAnchor = branchStartAnchor;
            }

            if (endAnchor) branchResultAnchors.push(endAnchor);
        });

        // --- MERGE LOGIC (ALWAYS RENDER) ---
        // Constraint: We always want to close the diamond.

        let branchAnchors = branchResultAnchors;
        if (branchAnchors.length === 0) {
            branchAnchors = [{ id: `stem-${node.id}`, type: 'stem', x: nodeX, y: busY } as any];
        }

        const maxY = Math.max(...branchAnchors.map(a => a.y));
        const mergeY = maxY + ctx.config.GAP_VERTICAL;
        const mergeBusY = mergeY - ctx.config.MERGE_BUS_OFFSET_Y;

        // 1. Create the MERGE ANCHOR (Permanent & Interactive)
        // This is the "Logically Continuation Anchor" requested by the user.
        // It belongs to the Condition Node and controls 'node.next'.
        const mergeAnchor = createAnchor(ctx, `merge-${node.id}`, 'merge', nodeX, mergeY, node.id, 'linear-next', {
            parentNodeId: node.id,
            containerType: 'main', // Writes to node.next
            ownerNodeId: node.id,  // Explicit ownership
            isInteractive: true,   // Always interactive
            isMerge: true
        });

        // 2. Connect Branch Ends -> Merge Point (Explicit Elbows)
        const nextNodeY = mergeY + ctx.config.GAP_VERTICAL;

        branchAnchors.forEach((anchor, i) => {
            // Full Path: Branch End -> Drop to Merge Level -> Horizontal to Center -> Drop to Next Top
            createRoute(ctx, `flow-merge-leg-${node.id}-${i}`, 'elbow', [
                { x: anchor.x, y: anchor.y },         // 1. Branch End
                { x: anchor.x, y: mergeBusY },        // 2. Drop to Merge Bus Level
                { x: nodeX, y: mergeBusY },           // 3. Travel Horizontally to Center
                { x: nodeX, y: nextNodeY }            // 4. Drop to Next Node
            ]);
        });

        // We do NOT create a LayoutBus entity for visual rendering anymore.
        // The elbow routes cover the horizontal segments.

        // Virtual Start for Next Node (The single point where they all met)
        const nextLayoutAnchor = createAnchor(ctx, `post-merge-layout-${node.id}`, 'virtual' as any, nodeX, nextNodeY);

        if (node.next) {
            return layoutNodeRecursive(node.next, nextLayoutAnchor, ctx, new Set(visited));
        }
        return nextLayoutAnchor;

    } else if (node.bodyRootId) {
        // --- LOOP LOGIC (Parallel Model) ---

        // 1. Bus
        const loopBusY = nodeBottomY + ctx.config.BUS_OFFSET_Y;
        createRoute(ctx, `loop-stem-${node.id}`, 'straight', [{ x: nodeX, y: nodeBottomY }, { x: nodeX, y: loopBusY }]);

        // 2. Distribute (Body & Next)
        // We reconstruct widths here. Logic matches measure pass.
        const bodyDimsWithGap = ctx.measureCache[node.bodyRootId || '']?.width || ctx.config.NODE_WIDTH;
        const bodyReservedWidth = bodyDimsWithGap + ctx.config.LOOP_RIGHT_SPACING;
        const nextDimsWidth = ctx.measureCache[node.next || '']?.width || ctx.config.NODE_WIDTH;

        const dist = distributeBranches(nodeX, [bodyReservedWidth, nextDimsWidth], ctx);

        // 3. Create Bus (Connects Body Center to Exit Center, clamped to Node Center)
        const busMinX = Math.min(dist.branchCenters[0], dist.branchCenters[1], nodeX);
        const busMaxX = Math.max(dist.branchCenters[0], dist.branchCenters[1], nodeX);

        // Calculate Return Channel X (Right edge of Body Slot)
        // bodyReservedWidth is the whole slot width. bodyCenterX is the center of that slot.
        // Right edge = bodyCenterX + bodyReservedWidth/2. 
        // Return Channel Center = Right Edge - (Spacing/2).

        // Let's recalculate precisely using the widths passed to distribute:
        // [bodyReservedWidth, nextDimsWidth]
        const bodySlotWidth = bodyDimsWithGap + ctx.config.LOOP_RIGHT_SPACING;
        const bodyCenterX = dist.branchCenters[0];
        const returnChannelX = bodyCenterX + (bodySlotWidth / 2) - (ctx.config.LOOP_RIGHT_SPACING / 2);

        const loopBus = createBus(ctx, `loop-bus-${node.id}`, loopBusY, busMinX, busMaxX, {
            returnChannelX
        });

        // --- BRANCH 1: BODY ---
        const bodyContentY = loopBusY + ctx.config.GAP_VERTICAL;

        // Route: Bus -> Body
        createRoute(ctx, `loop-bus-to-body-${node.id}`, 'straight', [{ x: bodyCenterX, y: loopBusY }, { x: bodyCenterX, y: bodyContentY }]);

        const bodyStartAnchor = createAnchor(ctx, `loop-body-start-${node.id}`, 'branch-start', bodyCenterX, bodyContentY, node.id, 'loop-body');

        let bodyEndAnchor: LayoutAnchor | undefined;
        if (node.bodyRootId) {
            bodyEndAnchor = layoutNodeRecursive(node.bodyRootId, bodyStartAnchor, ctx, new Set(visited));
        } else {
            // Empty Loop Body (Strict Meta)
            createAnchor(ctx, `slot-loop-body-${node.id}`, 'slot', bodyCenterX, bodyContentY, node.id, 'loop-body', {
                parentNodeId: node.id,
                containerType: 'loop-body',
                index: 0,
                isInteractive: true
            });
            bodyEndAnchor = bodyStartAnchor;
        }

        // RETURN ROUTE
        if (bodyEndAnchor) {
            // Use Metadata from Bus
            const channelX = loopBus.data.returnChannelX;

            createRoute(ctx, `loop-return-${node.id}`, 'elbow', [
                { x: bodyEndAnchor.x, y: bodyEndAnchor.y },
                { x: channelX, y: bodyEndAnchor.y },
                { x: channelX, y: loopBusY },
                { x: bodyCenterX, y: loopBusY }
            ]);
        }

        // --- BRANCH 2: EXIT (Next) ---
        const nextCenterX = dist.branchCenters[1];
        const exitContentY = loopBusY + ctx.config.GAP_VERTICAL;

        createRoute(ctx, `loop-bus-to-exit-${node.id}`, 'straight', [{ x: nextCenterX, y: loopBusY }, { x: nextCenterX, y: exitContentY }]);

        const exitAnchor = createAnchor(ctx, `loop-exit-start-${node.id}`, 'branch-start', nextCenterX, exitContentY);

        if (node.next) {
            return layoutNodeRecursive(node.next, exitAnchor, ctx, new Set(visited));
        } else {
            createAnchor(ctx, `loop-exit-slot-${node.id}`, 'slot', nextCenterX, exitContentY, node.id, 'loop-exit', {
                parentNodeId: node.id,
                containerType: 'loop-exit',
                index: 0,
                isInteractive: true // It's an empty slot after loop
            });
            return undefined;
        }

    } else {
        // --- LINEAR LOGIC ---

        // Special Case: End Node has no output
        if (node.type === 'end') {
            return undefined;
        }

        const gap = ctx.config.GAP_VERTICAL;
        // Middle of the line for the "Add Button"
        const slotY = nodeBottomY + (gap / 2);
        // Full gap for the next node
        const nextNodeY = nodeBottomY + gap;

        // Visual Link (Full length)
        createRoute(ctx, `link-${node.id}`, 'straight', [{ x: nodeX, y: nodeBottomY }, { x: nodeX, y: nextNodeY }]);

        // Interactive Slot (Middle)
        // This is where the user clicks/drops to insert

        createAnchor(ctx, `slot-${node.id}`, 'slot', nodeX, slotY, node.id, 'linear-next', {
            parentNodeId: node.id,
            containerType: 'main',
            isInteractive: true
        });

        // Virtual Anchor for Next Node Layout
        // This is NOT interactive, it just tells the recursion where to place the next node
        const nextLayoutAnchor = createAnchor(ctx, `layout-${node.id}`, 'virtual' as any, nodeX, nextNodeY);

        if (node.next) {
            return layoutNodeRecursive(node.next, nextLayoutAnchor, ctx, new Set(visited));
        }
        return nextLayoutAnchor;
    }
};

// --- FLOW STITCHER ---

const stitchFlows = (routes: LayoutRoute[]): { flows: import('./LayoutEngine.types').FlowPath[] } => {
    // Helper: Spatial Key
    const pKey = (p: { x: number; y: number }) => `${Math.round(p.x)},${Math.round(p.y)}`;

    // Build Adjacency Graph (Start -> Route)
    const routesByStart = new Map<string, LayoutRoute[]>();
    const routesByEnd = new Map<string, LayoutRoute[]>(); // Multiple incoming means merge

    routes.forEach(r => {
        if (!r.points || r.points.length < 2) return;
        const start = pKey(r.points[0]);
        const end = pKey(r.points[r.points.length - 1]);

        if (!routesByStart.has(start)) routesByStart.set(start, []);
        routesByStart.get(start)!.push(r);

        if (!routesByEnd.has(end)) routesByEnd.set(end, []);
        routesByEnd.get(end)!.push(r);
    });

    const flows: import('./LayoutEngine.types').FlowPath[] = [];
    const usedRoutes = new Set<string>();

    routes.forEach(startRoute => {
        if (usedRoutes.has(startRoute.id)) return;

        // Logic: A route starts a chain if:
        // 1. It has NO incoming route at its start point (Start Node)
        // 2. OR It has >1 incoming routes (Merge Point) - Merge stops previous, starts new.
        // 3. OR It is a Branch Start (Condition Output).
        //    (We trace from everything; if it has a linear predecessor, we skip it loop check handles it).

        const startKey = pKey(startRoute.points[0]);
        const incoming = routesByEnd.get(startKey) || [];
        const outgoing = routesByStart.get(startKey) || [];

        // START CONDITION:
        // - No incoming (Root)
        // - Multiple incoming (Merge)
        // - Branch Point (Outgoing > 1).

        if (incoming.length === 0 || incoming.length > 1 || outgoing.length > 1) {

            let curr: LayoutRoute | undefined = startRoute;
            const pathPoints: { x: number; y: number }[] = [];

            // STABLE ID LOGIC:
            // "ID FlowPath does not change"
            // We use the ID of the starting route. If the starting route ID is stable (e.g. 'link-root', 'flow-leg-X-Y'),
            // then the Flow ID 'flow-{startRoute.id}' will be stable as long as the start of the chain persists.
            const flowId = `flow-${curr.id}`;

            while (curr) {
                usedRoutes.add(curr.id);

                // Add points (dedup start if not first)
                if (pathPoints.length > 0) {
                    pathPoints.push(...curr.points.slice(1));
                } else {
                    pathPoints.push(...curr.points);
                }

                // Find next
                const endKey = pKey(curr.points[curr.points.length - 1]);
                const nextList = routesByStart.get(endKey) ?? [];

                // Stop if:
                // 1. No next route
                // 2. Next route has multiple incoming (Merge point)
                // 3. Ambiguous next (Branching) - Stitching stops at branches too

                if (nextList.length !== 1) {
                    curr = undefined;
                } else {
                    const nextRoute = nextList[0];
                    const nextIncoming = routesByEnd.get(endKey) || [];

                    if (nextIncoming.length > 1) {
                        // Stop at Merge Point
                        curr = undefined;
                    } else {
                        curr = nextRoute;
                        if (curr && usedRoutes.has(curr.id)) curr = undefined;
                    }
                }
            }

            if (pathPoints.length > 1) {
                flows.push({
                    id: flowId,
                    points: pathPoints,
                    type: 'main'
                });
            }
        }
    });

    return { flows };
};

export const calculateLayout = (
    rootId: string | undefined,
    nodes: NodeMap,
    config: LayoutConfig = DEFAULT_CONFIG
): LayoutResult => {
    const ctx: LayoutContext = {
        nodes,
        config,
        anchors: [],
        routes: [],
        buses: [],
        visualNodes: [],
        measureCache: {}
    };

    measureStructure(rootId, nodes, config, ctx.measureCache);

    const rootAnchor: LayoutAnchor = { id: 'root', type: 'root', x: 0, y: 50 };
    ctx.anchors.push(rootAnchor);

    layoutNodeRecursive(rootId, rootAnchor, ctx);

    // POST-PROCESSING: Stitch Flows
    const stitchResult = stitchFlows(ctx.routes);

    return {
        visualNodes: ctx.visualNodes,
        routes: ctx.routes,
        anchors: ctx.anchors,
        buses: ctx.buses,
        flows: stitchResult.flows
    };
};
