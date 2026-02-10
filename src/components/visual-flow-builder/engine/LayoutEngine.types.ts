export interface FlowNode {
    id: string;
    type: 'start' | 'action' | 'condition' | 'loop' | 'end';
    next?: string;
    branches?: FlowBranch[];
    // Loop specific
    bodyRootId?: string;
    data?: any;
}

export interface FlowBranch {
    id: string;
    label: string;
    rootNodeId?: string;
}

// --- STRICT LAYOUT ENTITIES ---

export interface StructuralDimensions {
    width: number;  // Full width required by the subtree (used by parent to reserve space)
    branchDistributionWidth: number; // Specific width for distributing branches along the bus
}

export interface LayoutAnchor {
    id: string;
    type: 'root' | 'node' | 'slot' | 'bus' | 'branch-start' | 'merge-input' | 'value-anchor' | 'virtual' | 'merge' | 'loop-exit';
    x: number;
    y: number;
    // Logical linkage (optional, for debugging)
    parentNodeId?: string;
    // Semantic Data
    role?: 'linear-next' | 'branch-start' | 'loop-body' | 'loop-exit';
    meta?: any;
}

export interface LayoutBus {
    id: string;
    y: number;
    xStart: number;
    xEnd: number;
    data?: any;
}

export interface LayoutRoute {
    id: string;
    points: { x: number; y: number }[];
    type: 'straight' | 'elbow' | 'bus' | 'loop-back';
}

export interface VisualNode {
    id: string;      // The Logical ID (e.g. Node ID or Branch ID)
    layoutId: string; // Unique Layout ID
    anchorId: string; // The Anchor this node is attached to
    type: 'action' | 'condition' | 'condition-value' | 'start' | 'end' | 'loop';

    // Calculated Visual Coordinates
    x: number;
    y: number;
    width: number;
    height: number;

    data?: any;
}

export interface FlowPath {
    id: string;
    points: { x: number; y: number }[];
    type: 'main' | 'branch' | 'return';
}

export interface LayoutResult {
    visualNodes: VisualNode[];
    routes: LayoutRoute[];
    anchors: LayoutAnchor[];
    buses: LayoutBus[];
    flows: FlowPath[];
}

export interface LayoutConfig {
    NODE_WIDTH: number;
    NODE_HEIGHT: number;

    VALUE_NODE_WIDTH: number;
    VALUE_NODE_HEIGHT: number;

    GAP_VERTICAL: number;
    GAP_HORIZONTAL: number;

    BUS_OFFSET_Y: number; // Node Bottom -> Bus Line
    VALUE_OFFSET_Y: number; // Bus Line -> Value Node Top
    MERGE_BUS_OFFSET_Y: number; // Distance from Merge Anchor UP to Merge Bus
    LOOP_RIGHT_SPACING: number; // Extra width reserved for the return line
}

export const DEFAULT_CONFIG: LayoutConfig = {
    NODE_WIDTH: 240, // Reduced from 260
    NODE_HEIGHT: 64, // Reduced from 80

    VALUE_NODE_WIDTH: 120,
    VALUE_NODE_HEIGHT: 32,

    GAP_VERTICAL: 60,
    GAP_HORIZONTAL: 40,

    BUS_OFFSET_Y: 24, // High Compactness: Reduced from 32
    VALUE_OFFSET_Y: 16, // Hyper-Compact: Reduced from 20
    MERGE_BUS_OFFSET_Y: 30,
    LOOP_RIGHT_SPACING: 40
};
