import { FlowNode, LayoutConfig, FlowBranch, StructuralDimensions } from './LayoutEngine.types';

type NodeMap = Record<string, FlowNode>;

export type MeasureCache = Record<string, StructuralDimensions & { branchWidths?: number[] }>;

// Helper to safely measure a branch root
const resolveBranchDims = (
    id: string | undefined,
    nodes: NodeMap,
    config: LayoutConfig,
    cache: MeasureCache,
    visited: Set<string> = new Set()
): StructuralDimensions => {
    if (!id) return { width: config.NODE_WIDTH, branchDistributionWidth: 0 };
    return measureStructure(id, nodes, config, cache, visited);
};

/**
 * PHASE 1: MEASURE (Bottom-Up)
 * Calculates STRICT Structural Dimensions.
 * Invariant: Value Nodes do NOT affect these calculations.
 */
export const measureStructure = (
    nodeId: string | undefined,
    nodes: NodeMap,
    config: LayoutConfig,
    cache: MeasureCache,
    visited: Set<string> = new Set() // Cycle Detection
): StructuralDimensions => {
    // 1. Terminal / Empty Case
    if (!nodeId || !nodes[nodeId]) {
        return {
            width: config.NODE_WIDTH,
            branchDistributionWidth: 0
        };
    }

    // CYCLE DETECTED!
    if (visited.has(nodeId)) {
        console.warn(`Cycle detected in layout at node ${nodeId}`);
        return { width: config.NODE_WIDTH, branchDistributionWidth: 0 };
    }
    visited.add(nodeId);

    const node = nodes[nodeId];

    // 2. Recursive Calculation
    let width = config.NODE_WIDTH;
    let branchDistributionWidth = 0;
    let branchWidths: number[] = [];

    if ((node.type === 'condition' || node.type === 'switch') && node.branches && node.branches.length > 0) {

        // Measure Branches
        branchWidths = node.branches.map(b =>
            measureStructure(b.rootNodeId, nodes, config, cache, new Set(visited)).width
        );

        // Calculate Distribution Width (Sum + Gaps)
        branchDistributionWidth = branchWidths.reduce((sum, w) => sum + w, 0) +
            (branchWidths.length - 1) * config.GAP_HORIZONTAL;

        // Structural Width = Max(Self, Branches)
        width = Math.max(config.NODE_WIDTH, branchDistributionWidth);

        // CRITICAL FIX: Measure 'next' (Merge Continuation)
        if (node.next) {
            const nextDims = measureStructure(node.next, nodes, config, cache, new Set(visited));
            width = Math.max(width, nextDims.width);
        }

    } else if (node.type === 'loop') {
        // Loop measures: Parallel Layout of Body and Next (Exit)
        // Width = BodyWidth (with return gap) + NextWidth + Gap

        // 1. Measure Body (Branch 1)
        const bodyDims = measureStructure(node.bodyRootId, nodes, config, cache, new Set(visited));
        const bodyDistWidth = bodyDims.width + config.LOOP_RIGHT_SPACING; // Reserve return channel

        // 2. Measure Next/Exit (Branch 2)
        const nextDims = measureStructure(node.next, nodes, config, cache, new Set(visited));

        // Distribution Width (for Bus)
        branchDistributionWidth = bodyDistWidth + config.GAP_HORIZONTAL + nextDims.width;

        // Loop Node itself might be wider?
        width = Math.max(config.NODE_WIDTH, branchDistributionWidth);

    } else if (node.next) {
        // Vertical Linear Flow
        const nextDims = measureStructure(node.next, nodes, config, cache, new Set(visited));
        width = Math.max(width, nextDims.width);
    }

    const result = { width, branchDistributionWidth };

    // Cache extra data like branchWidths for the Layout pass
    cache[nodeId] = { ...result, branchWidths };

    return result;
};
