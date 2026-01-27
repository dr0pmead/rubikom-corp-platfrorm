import { ReactNode } from 'react';

// --- 1. DATA (Graph) ---
export interface GraphNode {
    id: string;
    kind: string; // "action", "start", "custom-card"
    data?: any;
    next?: string;
    branches?: { id: string; label: string; rootNodeId?: string }[];
}

export interface GraphEdge {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string;
    targetHandle?: string;
}

export interface Graph {
    nodes: Record<string, GraphNode>;
    edges?: GraphEdge[];
    rootId?: string;
}

// --- 2. CONFIG (Registry) ---
export interface PortDefinition {
    id: string;
    type: 'input' | 'output';
    label?: string;
    multiple?: boolean;
}

export interface NodeDefinition {
    kind: string;
    label: string;
    ports: PortDefinition[];
    icon?: React.ComponentType<any>;
    color?: string;
    component?: React.ComponentType<{ node: GraphNode }>;
}

export type NodeRegistry = Record<string, NodeDefinition>;

// --- 3. LAYOUT (Brain) ---
export interface LayoutResult {
    visualNodes: Array<{
        id: string;
        x: number;
        y: number;
        width: number;
        height: number;
        data: any;
        kind: string;
    }>;
    routes: Array<{
        id: string;
        points: { x: number; y: number }[];
        type?: string;
    }>;
    buses?: Array<{
        id: string;
        xStart: number;
        xEnd: number;
        y: number;
    }>;
    anchors?: Array<{
        id: string;
        x: number;
        y: number;
        type: string;
        meta?: any;
    }>;
    viewport?: { width: number; height: number };
}

export interface ILayoutEngine {
    calculate: (
        graph: Graph,
        registry: NodeRegistry,
        config?: any
    ) => LayoutResult;
}

// --- 4. INTERACTION ---
export interface InteractionConfig {
    readonly?: boolean;
    allowCreateNodes?: boolean;
    allowDeleteNodes?: boolean;
    allowMoveNodes?: boolean;
    allowPanZoom?: boolean;
}

// --- 5. RENDER CONFIG ---
export interface RenderConfig {
    theme?: 'light' | 'dark';
    animationPreset?: 'premium-flow' | 'standard' | 'none';
    showGrid?: boolean;
    nodeComponent?: React.ComponentType<any>;
}

// --- 6. EVENTS ---
export interface NodeEditorEvents {
    // Selection
    onNodeSelect?: (nodeId: string | null) => void;

    // Mutation
    onNodeMove?: (nodeId: string, position: { x: number; y: number }) => void;
    onNodeAdd?: (kind: string, parentId?: string, anchorId?: string) => void;
    onNodeDelete?: (nodeId: string) => void;

    // Interaction
    onCanvasClick?: () => void;
    onSlotClick?: (anchorId: string, meta: any) => void;
}

// --- 7. COMMAND API (External Control) ---
export interface NodeEditorCommands {
    /**
     * Programmatically create a node. 
     */
    createNode: (params: { kind: string; data?: any; position?: { x: number; y: number } | 'auto' }) => void;

    /**
     * Start a drag operation for a new node from an external source (e.g. Sidebar).
     */
    startCreateDrag: (params: { kind: string; pointer: { x: number; y: number } }) => void;

    /**
     * Focus/Select a specific node
     */
    selectNode: (nodeId: string) => void;
}

// --- PROPS ---
export interface NodeEditorProps {
    graph: Graph;
    nodeRegistry: NodeRegistry;
    layoutEngine: ILayoutEngine;
    interaction?: InteractionConfig;
    renderConfig?: RenderConfig;
    events?: NodeEditorEvents;

    // Component
    className?: string;
    style?: React.CSSProperties;
    children?: ReactNode;

    // Initial State
    initialZoom?: number;
    initialPosition?: { x: number; y: number };
}
