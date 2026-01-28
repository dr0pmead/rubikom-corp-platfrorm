
import { FlowNode, LayoutAnchor } from './LayoutEngine.types';
import { AnchorMeta } from './InteractionEngine.types';

// --- CONFIGURATION ---

const HIT_TEST_THRESHOLD_Y = 60; // Max vertical distance to snap
const HIT_TEST_THRESHOLD_X = 100; // Max horizontal distance (secondary)

// --- HIT TESTING ---

/**
 * Finds the closest compatible slot anchor with Y-Axis priority.
 * 
 * Logic:
 * 1. Filter anchors by type 'slot' (or interactive).
 * 2. Filter by Vertical Threshold (|dy| < 60px).
 * 3. Sort by:
 *    a. Vertical Distance (Ascending)
 *    b. Horizontal Distance (Ascending)
 * 4. Return the best match or null.
 */
export const findClosestSlot = (
    pointerX: number,
    pointerY: number,
    anchors: LayoutAnchor[],
    excludeNodeId?: string // Don't snap to slots adjacent to the dragged node itself (optional optimization)
): LayoutAnchor | null => {

    // 1. Filter candidates
    const candidates = anchors.filter(anchor => {
        if (anchor.type !== 'slot' && anchor.type !== 'branch-start' && anchor.type !== 'loop-exit' && anchor.type !== 'merge') return false;

        // Strict typing check (in runtime we check existence)
        if (!anchor.meta) return false;

        // Visual Thresholds
        const dy = Math.abs(anchor.y - pointerY);
        const dx = Math.abs(anchor.x - pointerX);

        if (dy > HIT_TEST_THRESHOLD_Y) return false;
        if (dx > HIT_TEST_THRESHOLD_X) return false;

        return true;
    });

    if (candidates.length === 0) return null;

    // 2. Sort by Y-priority
    candidates.sort((a, b) => {
        const dyA = Math.abs(a.y - pointerY);
        const dyB = Math.abs(b.y - pointerY);

        if (dyA !== dyB) return dyA - dyB; // Primary: Vertical

        const dxA = Math.abs(a.x - pointerX);
        const dxB = Math.abs(b.x - pointerX);

        if (dxA !== dxB) return dxA - dxB; // Secondary: Horizontal

        // Tertiary: Type Priority (Slot/Merge > Everything else)
        const isASlot = a.type === 'slot' || a.type === 'merge';
        const isBSlot = b.type === 'slot' || b.type === 'merge';

        if (isASlot && !isBSlot) return -1;
        if (isBSlot && !isASlot) return 1;

        return 0;
    });

    return candidates[0];
};

// --- INTENT CALCULATION ---

/**
 * Calculates the user's Intent based on state and target.
 * Pure logic: State + Target -> Intent.
 * NO DSL mutation here.
 */
export const calculateIntent = (
    state: import('./InteractionEngine.types').InteractionState,
    targetAnchor: LayoutAnchor
): import('./InteractionEngine.types').InteractionIntent | null => {

    if (!targetAnchor.meta) return null;

    if (state.mode === 'DRAGGING_PALETTE' && state.draggedNodeType) {
        return {
            type: 'INSERT',
            nodeType: state.draggedNodeType,
            target: targetAnchor.meta,
            tempId: 'preview-insert-node' // Stable ID for preview
        };
    }

    if ((state.mode === 'DRAGGING_NODE' || state.mode === 'DRAGGING_SELECTION') && state.draggedNodeId) {
        // Prevent moving node to itself or immediate neighbor (optimization)
        if (targetAnchor.meta.parentNodeId === state.draggedNodeId) return null;

        // If Multi-Selection, also prevent dropping on any of the selected nodes
        if (state.mode === 'DRAGGING_SELECTION' && state.selectedNodeIds?.includes(targetAnchor.meta.parentNodeId!)) {
            return null;
        }

        return {
            type: 'MOVE',
            nodeId: state.draggedNodeId,
            target: targetAnchor.meta
        };
    }

    return null;
};
