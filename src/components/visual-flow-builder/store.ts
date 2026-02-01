
import { create } from 'zustand';
import { FlowNode, FlowState, NodeType } from './types';
import { applyIntent as applyIntentDomain, detachNode, insertNodeAtAnchor } from './domain/FlowDomain';
import { InteractionIntent } from './engine/InteractionEngine.types';
import { useNodeCatalog } from './store/catalog';
import { NodeDefinition } from './registry';

// Initial Mock Data
// Initial Mock Data (Clean State)
const initialNodes: Record<string, FlowNode> = {
    'root': {
        id: 'root',
        type: 'start',
        data: { title: '\u041d\u0430\u0447\u0430\u043b\u043e', status: 'success' },
        next: 'end'
    },
    'end': {
        id: 'end',
        type: 'end',
        data: { title: '\u041a\u043e\u043d\u0435\u0446' }
    }
};

const applyNodeDefinition = (node: FlowNode, def?: NodeDefinition): FlowNode => {
    if (!def) return node;

    const data = { ...(node.data || {}) };
    const defTitle = def.getTitle ? def.getTitle(data) : def.title;

    if (!data.title || data.title === node.type) {
        if (defTitle) data.title = defTitle;
    }

    if (!data.description && def.description) {
        data.description = def.description;
    }

    if (!data.icon && def.icon) {
        data.icon = def.icon;
    }

    let branches = node.branches;
    if (branches && def.flow?.branches?.length) {
        const labelById = new Map(def.flow.branches.map((b) => [b.id, b.label]));
        branches = branches.map((branch) => ({
            ...branch,
            label: branch.label ?? labelById.get(branch.id) ?? branch.label
        }));
    }

    return {
        ...node,
        data,
        branches
    };
};

interface VisualFlowStore extends FlowState {
    getNode: (id: string) => FlowNode | undefined;
    addNode: (parentId: string, type: NodeType, position?: 'next' | 'branch', branchId?: string) => void;
    insertNodeAfter: (afterNodeId: string, newNode: FlowNode) => void;
    removeNode: (id: string) => void;
    moveNode: (nodeId: string, afterNodeId: string) => void;
    clearIsNew: (nodeId: string) => void;
    // Reorder function - moves node to different position in linked list
    reorderNode: (nodeId: string, targetIndex: number) => void;
    // Group functions
    toggleGroupCollapse: (groupId: string) => void;
    addToGroup: (nodeId: string, groupId: string) => void;
    createGroupFromNodes: (nodeIds: string[]) => void;
    addBranch: (nodeId: string) => void;
    addBranch: (nodeId: string) => void;
    removeBranch: (nodeId: string, branchId: string) => void;
    toggleCollapse: (nodeId: string) => void; // Generic collapse for any node


    // Updates
    updateNodeData: (nodeId: string, data: Partial<any>) => void;

    // UI State
    isDragging: boolean;
    setIsDragging: (isDragging: boolean) => void;

    // Selection
    selectedNodeIds: string[];
    selectNodes: (ids: string[]) => void;
    addToSelection: (ids: string[]) => void;
    clearSelection: () => void;

    // Registry Mode (Business Domain)
    domainMode: 'hr' | 'loyalty' | 'crm' | 'general';
    setDomainMode: (mode: 'hr' | 'loyalty' | 'crm' | 'general') => void;

    // Editor Architecture Config (Technical Mode)
    archMode: EditorMode;
    extensions: EditorExtensions;
    configureEditor: (mode: EditorMode, extensions?: EditorExtensions) => void;

    // Semantic Action
    insertNode: (anchor: any, type: NodeType) => void;
    applyIntent: (intent: InteractionIntent) => void;
    moveNodes: (ids: string[], target: any) => void;
    setGraph: (graph: FlowState) => void;
    resetGraph: () => void;
}

export const useFlowStore = create<VisualFlowStore>((set, get) => ({
    nodes: initialNodes,
    rootId: 'root',
    isDragging: false,

    isDragging: false,
    selectedNodeIds: [],

    setIsDragging: (isDragging) => set({ isDragging }),
    selectNodes: (ids) => set({ selectedNodeIds: ids }),
    addToSelection: (ids) => set((state) => ({
        selectedNodeIds: [...new Set([...state.selectedNodeIds, ...ids])]
    })),
    clearSelection: () => set({ selectedNodeIds: [] }),

    // Default Configuration
    domainMode: 'hr',
    archMode: 'workflow',
    extensions: { palette: true, settings: true, execution: true },

    setDomainMode: (mode) => set({ domainMode: mode }),

    configureEditor: (mode, extensions) => set(state => ({
        archMode: mode,
        extensions: { ...state.extensions, ...extensions }
    })),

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
    },

    clearIsNew: (nodeId) => {
        set((state) => {
            const node = state.nodes[nodeId];
            if (!node || !node.data.isNew) return state;

            return {
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...node,
                        data: { ...node.data, isNew: false }
                    }
                }
            };
        });
    },

    reorderNode: (nodeId, targetIndex) => {
        set((state) => {
            const { nodes, rootId } = state;

            // Get current order
            const orderedIds: string[] = [];
            let currentId: string | undefined = rootId;
            while (currentId && nodes[currentId]) {
                orderedIds.push(currentId);
                currentId = nodes[currentId].next;
            }

            const sourceIndex = orderedIds.indexOf(nodeId);
            if (sourceIndex === -1 || sourceIndex === targetIndex) {
                return state;
            }

            // Reorder array
            const newOrder = [...orderedIds];
            newOrder.splice(sourceIndex, 1);
            newOrder.splice(targetIndex, 0, nodeId);

            // Rebuild linked list
            const newNodes = { ...nodes };
            for (let i = 0; i < newOrder.length; i++) {
                const id = newOrder[i];
                const nextId = i < newOrder.length - 1 ? newOrder[i + 1] : undefined;
                newNodes[id] = { ...newNodes[id], next: nextId };
            }

            console.log('STORE: reorderNode', nodeId, 'from', sourceIndex, 'to', targetIndex);
            return { nodes: newNodes };
        });
    },

    toggleGroupCollapse: (groupId) => {
        set((state) => {
            const group = state.nodes[groupId];
            if (!group || group.type !== 'group') return state;

            return {
                nodes: {
                    ...state.nodes,
                    [groupId]: {
                        ...group,
                        data: { ...group.data, isCollapsed: !group.data.isCollapsed }
                    }
                }
            };
        });
    },

    addToGroup: (nodeId, groupId) => {
        set((state) => {
            const nodes = { ...state.nodes };
            const group = nodes[groupId];
            const nodeToAdd = nodes[nodeId];

            if (!group || group.type !== 'group' || !nodeToAdd) {
                console.error('addToGroup: invalid group or node');
                return state;
            }

            // Remove node from main flow (find parent and update its next)
            const parentKey = Object.keys(nodes).find(key => nodes[key].next === nodeId);
            if (parentKey) {
                nodes[parentKey] = {
                    ...nodes[parentKey],
                    next: nodeToAdd.next // Skip the node being moved
                };
            }

            // Clear node's next (it's now inside group)
            nodes[nodeId] = { ...nodeToAdd, next: undefined };

            // Add to group's children
            const currentChildren = group.children || [];
            nodes[groupId] = {
                ...group,
                children: [...currentChildren, nodeId]
            };

            console.log('STORE: addToGroup', nodeId, 'to', groupId);
            return { nodes };
        });
    },

    createGroupFromNodes: (nodeIds) => {
        if (nodeIds.length === 0) return;

        set((state) => {
            const nodes = { ...state.nodes };
            const groupId = crypto.randomUUID();

            // Find where first node is in the flow
            const firstNodeId = nodeIds[0];
            const firstNode = nodes[firstNodeId];
            if (!firstNode) return state;

            // Find parent of first node
            const parentKey = Object.keys(nodes).find(key => nodes[key].next === firstNodeId);

            // Find last node's next (to connect group)
            const lastNodeId = nodeIds[nodeIds.length - 1];
            const lastNode = nodes[lastNodeId];
            const nextAfterGroup = lastNode?.next;

            // Create group node
            nodes[groupId] = {
                id: groupId,
                type: 'group',
                data: {
                    title: '\u0411\u043b\u043e\u043a \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0439',
                    isNew: true,
                    isCollapsed: false
                },
                next: nextAfterGroup,
                children: nodeIds
            };

            // Update parent to point to group
            if (parentKey) {
                nodes[parentKey] = { ...nodes[parentKey], next: groupId };
            }

            // Clear next pointers of grouped nodes (except internal links)
            nodeIds.forEach((id, index) => {
                if (index === nodeIds.length - 1) {
                    // Last node - clear next
                    nodes[id] = { ...nodes[id], next: undefined };
                }
                // Internal nodes keep their next if pointing to another grouped node
            });

            console.log('STORE: createGroupFromNodes', nodeIds, 'new group:', groupId);
            return { nodes };
        });
    },

    updateNodeData: (nodeId, data) => {
        set((state) => {
            const node = state.nodes[nodeId];
            if (!node) return state;

            return {
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...node,
                        data: { ...node.data, ...data }
                    }
                }
            };
        });
    },

    // SEMANTIC INSERTION
    insertNode: (anchor: any, type: NodeType) => {
        // Map legacy arguments to Intent
        const intent: InteractionIntent = {
            type: 'INSERT',
            nodeType: type,
            target: anchor as any // Trust the anchor is Meta compatible
        };
        // Dispatch Intent
        get().applyIntent(intent);
    },

    // INTENT ACTION (The Frozen Standard)
    applyIntent: (intent) => {
        set((state) => {
            const { nodes, rootId } = applyIntentDomain(state.nodes, state.rootId, intent);
            return { nodes, rootId };
        });
    },

    // --- CRUD ACTIONS (Server Imitation) ---

    updateNode: (id, patch) => {
        set(state => {
            const node = state.nodes[id];
            if (!node) return {};

            // Deep merge data if needed
            // Deep merge data if needed
            // FIX: Allow patching root properties (like branches) as well as data
            // If patch contains 'data', merge it.
            // If patch contains root keys (like 'branches'), merge them.

            const { data: patchData, ...rootPatch } = patch;
            const newData = { ...node.data, ...(patchData || {}) };

            const nextNode = {
                ...node,
                ...rootPatch,
                data: newData
            };

            return {
                nodes: { ...state.nodes, [id]: nextNode }
            };
        });
    },

    deleteNode: (id) => {
        set(state => {
            // Reuse FlowDomain logic via Intent if possible to handle links
            // But user asked for "deleteNode" specifically. 
            // Better to use DELETE INTENT for consistency!

            // Re-using applyIntentDomain logic is safer than manual delete
            // But we need to use the store's applyIntent.

            // However, inside set(), we can't call get().applyIntent easily without breaking transaction?
            // Actually get().applyIntent calls set().
            // So we can just call get().applyIntent outside? No, this is inside definition.

            // Let's call applyIntent directly?
            // "applyIntent" is available on the store instance.
            // But here we are defining the store.

            // Simplest: Call Helper
            const intent = { type: 'DELETE', nodeId: id, target: { parentNodeId: 'na', containerType: 'main', index: 0 } as any }; // Target dummy for delete
            const { nodes, rootId } = applyIntentDomain(state.nodes, state.rootId, intent);
            return { nodes, rootId };
        });
    },
    addBranch: (nodeId) => {
        set(state => {
            const node = state.nodes[nodeId];
            if (!node || !node.branches) return {};

            const newBranchId = crypto.randomUUID();
            const newBranch = {
                id: newBranchId,
                label: `\u0412\u0435\u0442\u043a\u0430 ${node.branches.length + 1}`
            };

            const nextNode = {
                ...node,
                branches: [...node.branches, newBranch]
            };

            return {
                nodes: { ...state.nodes, [nodeId]: nextNode }
            };
        });
    },

    removeBranch: (nodeId, branchId) => {
        set(state => {
            const node = state.nodes[nodeId];
            if (!node || !node.branches) return {};

            // Simply filter out the branch
            const nextBranches = node.branches.filter(b => b.id !== branchId);

            const nextNode = {
                ...node,
                branches: nextBranches
            };

            return {
                nodes: { ...state.nodes, [nodeId]: nextNode }
            };
        });
    },

    toggleCollapse: (nodeId) => {
        set((state) => {
            const node = state.nodes[nodeId];
            if (!node) return state;

            return {
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...node,
                        data: { ...node.data, isCollapsed: !node.data.isCollapsed }
                    }
                }
            };
        });
    },

    moveNodes: (ids, target) => {
        set(state => {
            let nextNodes = { ...state.nodes };
            let nextRootId = state.rootId;
            let currentTarget = { ...target };

            console.log('🔄 STORE: moveNodes START', { ids, target });

            // 1. Detach all nodes first (Safe Removal)
            // We verify if we are moving the Root
            ids.forEach(id => {
                if (nextRootId === id) {
                    const n = nextNodes[id];
                    if (n) nextRootId = n.next || 'end'; // Fallback to end if empty? Or undefined.
                }
                // Use Domain Helper to safely unlink
                nextNodes = detachNode(nextNodes, id);
            });

            // 2. Insert nodes sequentially
            ids.forEach((id, index) => {
                if (index === 0) {
                    // First node goes to the Drop Target
                    if (currentTarget.parentNodeId === 'system-start') {
                        // Special Case: New Root
                        const oldRoot = nextRootId;
                        nextRootId = id;
                        if (oldRoot && nextNodes[id]) {
                            nextNodes[id] = { ...nextNodes[id], next: oldRoot };
                        }
                    } else {
                        nextNodes = insertNodeAtAnchor(nextNodes, id, currentTarget);
                    }
                } else {
                    // Subsequent nodes follow the previous one (Linear Chain)
                    const prevId = ids[index - 1];
                    const chainTarget = {
                        parentNodeId: prevId,
                        containerType: 'main',
                        index: 0
                    };
                    nextNodes = insertNodeAtAnchor(nextNodes, id, chainTarget as any);
                }
            });

            console.log('✅ STORE: moveNodes COMPLETE', { nextRootId });
            return { nodes: nextNodes, rootId: nextRootId }; // Return updated state
        });
    },

    setGraph: (graph) => {
        const defs = useNodeCatalog.getState().definitions;
        const nextNodes = Object.fromEntries(
            Object.entries(graph.nodes).map(([id, node]) => {
                const def = defs[node.type];
                return [id, applyNodeDefinition(node, def)];
            })
        );

        set({
            nodes: nextNodes,
            rootId: graph.rootId,
            selectedNodeIds: [],
            isDragging: false,
        });
    },

    resetGraph: () => {
        set({
            nodes: initialNodes,
            rootId: 'root',
            selectedNodeIds: [],
            isDragging: false,
        });
    },
}));
