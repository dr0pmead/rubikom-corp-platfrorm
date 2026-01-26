
import { IconData } from '@gravity-ui/uikit';

export type NodeType = 'start' | 'end' | 'action' | 'condition' | 'loop' | 'group';

export interface FlowNode {
    id: string;
    type: NodeType;
    data: {
        title: string;
        description?: string;
        icon?: any; // Gravity UI Icon
        status?: 'idle' | 'running' | 'success' | 'error';
        isNew?: boolean; // For entry animation
        isCollapsed?: boolean; // For group nodes - collapsed state
        [key: string]: any;
    };

    // Linked List logic (Main Spine)
    next?: string; // ID of the next node

    // Branching/Nesting logic
    branches?: FlowBranch[];
    // For 'group' nodes - contains child node IDs in order
    children?: string[];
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
