
import { create } from 'zustand';
import { FlowNode, FlowState, NodeType } from './types';

// Initial Mock Data
const initialNodes: Record<string, FlowNode> = {
    'root': {
        id: 'root',
        type: 'start',
        data: { title: 'Start', status: 'success' },
        next: 'step-1'
    },
    'step-1': {
        id: 'step-1',
        type: 'action',
        data: { title: 'Prepare Document', description: 'Validate fields' },
        next: 'end'
    },
    'end': {
        id: 'end',
        type: 'end',
        data: { title: 'End' }
    }
};

interface VisualFlowStore extends FlowState {
    getNode: (id: string) => FlowNode | undefined;
    addNode: (parentId: string, type: NodeType, position?: 'next' | 'branch', branchId?: string) => void;
    // insertion logic: insert 'newNode' AFTER 'afterNodeId'
    insertNodeAfter: (afterNodeId: string, newNode: FlowNode) => void;
    removeNode: (id: string) => void;
    moveNode: (nodeId: string, afterNodeId: string) => void;
}

export const useFlowStore = create<VisualFlowStore>((set, get) => ({
    nodes: initialNodes,
    rootId: 'root',

    getNode: (id) => get().nodes[id],

    insertNodeAfter: (afterNodeId, newNode) => {
        console.log('STORE: insertNodeAfter called', afterNodeId, newNode);
        set((state) => {
            const nodes = { ...state.nodes };
            const prevNode = nodes[afterNodeId];

            if (!prevNode) {
                console.error('STORE: prevNode not found', afterNodeId);
                return state;
            }

            // Link updates:
            // prevNode -> newNode -> oldNext
            const oldNextId = prevNode.next;

            // 1. Update prevNode to point to newNode
            nodes[afterNodeId] = {
                ...prevNode,
                next: newNode.id
            };

            // 2. Add newNode pointing to oldNext
            nodes[newNode.id] = {
                ...newNode,
                data: { ...newNode.data, isNew: true }, // Tag as new for animation
                next: oldNextId
            };

            console.log('STORE: State updated', nodes);
            return { nodes };
        });
    },

    removeNode: (id) => {
        set((state) => {
            const nodes = { ...state.nodes };
            const targetNode = nodes[id];

            if (!targetNode) return state;

            // Find parent pointing to this node
            const parentKey = Object.keys(nodes).find(key => nodes[key].next === id);

            if (parentKey) {
                // Link parent to target's next
                nodes[parentKey] = {
                    ...nodes[parentKey],
                    next: targetNode.next
                };
            }

            // Remove target
            delete nodes[id];

            return { nodes };
        });
    },

    moveNode: (nodeId, afterNodeId) => {
        // Simple move: remove then insert
        const node = get().nodes[nodeId];
        if (!node) return;

        get().removeNode(nodeId);

        // Reset next pointer before re-inserting
        const newNode = { ...node, next: undefined };
        get().insertNodeAfter(afterNodeId, newNode);
    },

    addNode: (parentId, type, position, branchId) => {
        // Basic impl for now
        console.log('Add node', parentId, type);
    }
}));
