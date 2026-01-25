
import { IconData } from '@gravity-ui/uikit';

export type NodeType = 'start' | 'end' | 'action' | 'condition' | 'loop';

export interface FlowNode {
    id: string;
    type: NodeType;
    data: {
        title: string;
        description?: string;
        icon?: any; // Gravity UI Icon
        status?: 'idle' | 'running' | 'success' | 'error';
        [key: string]: any;
    };

    // Linked List logic (Main Spine)
    next?: string; // ID of the next node

    // Branching/Nesting logic
    // For 'condition', we might have multiple output paths (branches)
    branches?: FlowBranch[];
    // For 'loop' or 'group', we might have children (nested flow)
    children?: string[]; // IDs of start nodes of children sequences? Or just child flows?
    // Let's stick to "branches" for conditions. Loops might wrap a sequence.
    // For simplicity MVP: Linear flow + Branches.
}

export interface FlowBranch {
    id: string;
    label: string; // "True", "False", "Case 1"
    rootNodeId?: string; // The first node in this branch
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
