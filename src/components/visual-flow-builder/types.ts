import { IconData } from '@gravity-ui/uikit';

// --- UNIVERSAL NODE & GRAPH TYPES ---
export type NodeType = string; // Universal string key (e.g., 'crm:deal', 'logic:if')

export type EditorMode = 'workflow' | 'automation' | 'visualization' | 'structure' | 'readonly';

export interface EditorExtensions {
    palette?: boolean;   // Enable Sidebar
    settings?: boolean;  // Enable Settings Drawer
    execution?: boolean; // Enable 'Run' features
    hierarchy?: boolean; // Enforce Tree structure
    drillDown?: boolean; // Enable Sub-graphs
}

export interface FlowBranch {
    id: string; // matches output id (e.g. 'true', 'false', 'case-1')
    rootNodeId?: string; // The first node in this branch
    label?: string;
    data?: Record<string, any>;
}

export interface FlowNode {
    id: string;
    type: NodeType;
    data: {
        title: string;
        description?: string;
        icon?: any; // Gravity UI Icon
        status?: 'idle' | 'running' | 'success' | 'error';
        isNew?: boolean; // For entry animation
        isCollapsed?: boolean; // For group nodes
        [key: string]: any;
    };

    // Linked List / Tree Logic
    next?: string; // Standard linear next
    branches?: FlowBranch[]; // For decision nodes (gateway)
    children?: string[]; // For group nodes
    bodyRootId?: string; // For loop nodes
}



export interface FlowState {
    nodes: Record<string, FlowNode>;
    rootId: string;
}

export interface DragItemData {
    type: NodeType;
    label: string;
    icon?: any;
}
