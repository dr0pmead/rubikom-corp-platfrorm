export interface Vec2 {
    x: number;
    y: number;
}

export type RenderPhase = 'idle' | 'entering' | 'moving' | 'leaving';

export interface RenderNodeState {
    id: string;
    // Current layout target (final destination)
    layoutPos: Vec2;

    // Animation Start State (Where it comes from)
    prev: Vec2;
    // Animation End State (Where it is going)
    next: Vec2;

    width: number;
    height: number;

    phase: RenderPhase;

    // Semantic info for renderer (e.g. badge, label)
    type: string;
    data?: any;
    layoutId: string; // For keying
    animate: boolean; // Controls whether this node participates in global layout animations
}

export interface RenderEdgeState {
    id: string;

    // Connectivity (Logical)
    fromNodeId: string;
    fromAnchorId: string;

    toNodeId: string;
    toAnchorId: string;

    // Animation State
    flow: number; // 0..1 (Hydraulic progress)
    phase: RenderPhase;

    // Route Geometry (Control points for the curve)
    // Note: These are RELATIVE to anchors or generic control points. 
    // The Renderer will bind successful start/end to the Node's animated position.
    points: Vec2[];
    type: 'straight' | 'elbow' | 'bus';
}

export interface RenderState {
    nodes: Map<string, RenderNodeState>;
    edges: Map<string, RenderEdgeState>;
    paths: Map<string, RenderPathState>; // NEW: Continuous Flow Paths
}

export interface RenderPathState {
    id: string;
    d: string; // SVG Path Data
    points: Vec2[]; // Raw points for debug/logic
    color?: string;
    width?: number;
    opacity: number;
}

export interface RenderContext {
    type: 'init' | 'insert' | 'remove' | 'move' | 'drag-start' | 'drag-end';

    // For 'insert'
    insertedNodeId?: string;
    sourceAnchorPos?: Vec2; // Where it visually spawns from

    // For 'remove'
    removedNodeId?: string;
    targetAnchorPos?: Vec2; // Where it visually shrinks to

    // For 'drag'
    draggedNodeId?: string;
}
