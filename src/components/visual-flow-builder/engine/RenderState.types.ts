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

// For 'drag'
draggedNodeId ?: string;
}

export interface RenderPathState {
    id: string;
    d: string;
    points: Vec2[];
    opacity: number;
    pathLength?: number; // 0..1
}

export interface RenderState {
    nodes: Map<string, RenderNodeState>;
    edges: Map<string, RenderEdgeState>;
    paths: Map<string, RenderPathState>;
}
