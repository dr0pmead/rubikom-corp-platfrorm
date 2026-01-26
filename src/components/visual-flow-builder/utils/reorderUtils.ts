/**
 * Reorder Utilities for Visual Flow Builder
 * 
 * Handles node reordering logic with cascade animations
 * When node 3 moves up to position 1: [1,2,3] → [3,1,2]
 * All affected nodes shift accordingly
 */

import { FlowNode } from '../types';

export interface ReorderResult {
    newOrder: string[];
    animations: NodeAnimation[];
}

export interface NodeAnimation {
    nodeId: string;
    direction: 'up' | 'down';
    offset: number; // pixels to animate
}

/**
 * Get ordered list of node IDs from linked list structure
 */
export function getOrderedNodeIds(
    nodes: Record<string, FlowNode>,
    rootId: string
): string[] {
    const result: string[] = [];
    let currentId: string | undefined = rootId;

    while (currentId && nodes[currentId]) {
        result.push(currentId);
        currentId = nodes[currentId].next;
    }

    return result;
}

/**
 * Calculate which nodes need animation when dragging
 * @param orderedIds - current order of node IDs
 * @param draggedId - ID of node being dragged
 * @param targetIndex - index where node will be dropped
 * @returns animations for each affected node
 */
export function calculateSwapAnimations(
    orderedIds: string[],
    draggedId: string,
    targetIndex: number,
    nodeHeight: number = 80 // approximate height of a node + spacing
): NodeAnimation[] {
    const sourceIndex = orderedIds.indexOf(draggedId);
    if (sourceIndex === -1 || sourceIndex === targetIndex) {
        return [];
    }

    const animations: NodeAnimation[] = [];

    if (sourceIndex < targetIndex) {
        // Dragging DOWN: nodes between source and target shift UP
        for (let i = sourceIndex + 1; i <= targetIndex; i++) {
            animations.push({
                nodeId: orderedIds[i],
                direction: 'up',
                offset: -nodeHeight
            });
        }
    } else {
        // Dragging UP: nodes between target and source shift DOWN
        for (let i = targetIndex; i < sourceIndex; i++) {
            animations.push({
                nodeId: orderedIds[i],
                direction: 'down',
                offset: nodeHeight
            });
        }
    }

    return animations;
}

/**
 * Reorder nodes in the linked list
 * Returns new nodes object with updated next pointers
 */
export function reorderNodes(
    nodes: Record<string, FlowNode>,
    rootId: string,
    draggedId: string,
    targetIndex: number
): Record<string, FlowNode> {
    const orderedIds = getOrderedNodeIds(nodes, rootId);
    const sourceIndex = orderedIds.indexOf(draggedId);

    if (sourceIndex === -1 || sourceIndex === targetIndex) {
        return nodes;
    }

    // Create new order
    const newOrder = [...orderedIds];
    newOrder.splice(sourceIndex, 1); // Remove from old position
    newOrder.splice(targetIndex, 0, draggedId); // Insert at new position

    // Rebuild linked list
    const newNodes = { ...nodes };

    for (let i = 0; i < newOrder.length; i++) {
        const nodeId = newOrder[i];
        const nextId = i < newOrder.length - 1 ? newOrder[i + 1] : undefined;

        newNodes[nodeId] = {
            ...newNodes[nodeId],
            next: nextId
        };
    }

    return newNodes;
}

/**
 * Find the index where a node would be inserted based on Y position
 */
export function findInsertIndex(
    orderedIds: string[],
    draggedId: string,
    pointerY: number,
    getNodeRect: (nodeId: string) => DOMRect | null
): number {
    const sourceIndex = orderedIds.indexOf(draggedId);

    for (let i = 0; i < orderedIds.length; i++) {
        if (orderedIds[i] === draggedId) continue;

        const rect = getNodeRect(orderedIds[i]);
        if (!rect) continue;

        const midY = rect.top + rect.height / 2;

        // If pointer is above this node's midpoint
        if (pointerY < midY) {
            // If dragging from below, adjust index
            if (sourceIndex > i) {
                return i;
            }
            return Math.max(0, i);
        }
    }

    return orderedIds.length - 1;
}
