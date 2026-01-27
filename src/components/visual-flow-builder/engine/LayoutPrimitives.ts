import {
    LayoutContext,
    LayoutAnchor,
    LayoutRoute,
    LayoutBus,
    VisualNode
} from './LayoutEngine.types';

/**
 * CORE PRIMITIVES
 * Abstracting geometry creation from flow logic.
 */

export const createAnchor = (
    ctx: LayoutContext,
    id: string,
    type: LayoutAnchor['type'],
    x: number,
    y: number,
    parentNodeId?: string,
    role?: LayoutAnchor['role'],
    meta?: any
): LayoutAnchor => {
    const anchor: LayoutAnchor = { id, type, x, y, parentNodeId, role, meta };
    ctx.anchors.push(anchor);
    return anchor;
};

export const createBus = (
    ctx: LayoutContext,
    id: string,
    y: number,
    xStart: number,
    xEnd: number,
    data?: any
): LayoutBus => {
    // Entity
    const bus: LayoutBus = { id, y, xStart, xEnd, data };
    ctx.buses.push(bus);
    // REMOVED DUPLICATE VISUAL ROUTE PUSH
    // ctx.routes.push(...) was causing double rendering (Line + Path)
    return bus;
};

export const createRoute = (
    ctx: LayoutContext,
    id: string,
    type: LayoutRoute['type'],
    points: { x: number; y: number }[]
): void => {
    ctx.routes.push({ id, type, points });
};

export const createVisualNode = (
    ctx: LayoutContext,
    nodeId: string,
    layoutId: string,
    anchorId: string,
    type: VisualNode['type'],
    x: number,
    y: number,
    data?: any,
    overrideWidth?: number,
    overrideHeight?: number
): void => {
    ctx.visualNodes.push({
        id: nodeId,
        layoutId,
        anchorId,
        type,
        x,
        y,
        width: overrideWidth || ctx.config.NODE_WIDTH,
        height: overrideHeight || ctx.config.NODE_HEIGHT,
        data
    });
};

/**
 * Branch Distribution Logic
 * Calculates X positions for a set of branches (Logic or Parallel).
 */
export const distributeBranches = (
    centerNodeX: number,
    branchWidths: number[],
    ctx: LayoutContext
) => {
    const totalGap = (branchWidths.length - 1) * ctx.config.GAP_HORIZONTAL;
    const totalWidth = branchWidths.reduce((sum, w) => sum + w, 0) + totalGap;

    let currentX = centerNodeX - totalWidth / 2;

    // Calculate centers for each branch
    const branchCenters = branchWidths.map(w => {
        const center = currentX + w / 2;
        currentX += w + ctx.config.GAP_HORIZONTAL;
        return center;
    });

    return {
        totalWidth,
        branchCenters,
        minX: branchCenters[0],
        maxX: branchCenters[branchCenters.length - 1]
    };
};
