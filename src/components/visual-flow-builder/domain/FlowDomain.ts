
import { FlowNode } from '../types';
import { useNodeCatalog } from '../store/catalog';
import { AnchorMeta, InteractionIntent } from '../engine/InteractionEngine.types';

// --- HELPER: Detach Node ---

export const detachNode = (nodes: Record<string, FlowNode>, nodeId: string): Record<string, FlowNode> => {
    const nextNodes = { ...nodes };
    const targetNode = nextNodes[nodeId];
    if (!targetNode) return nodes;

    // Find parent
    const parentId = Object.keys(nextNodes).find(k => {
        const n = nextNodes[k];
        if (n.next === nodeId) return true;
        if (n.bodyRootId === nodeId) return true;
        if (n.branches?.some(b => b.rootNodeId === nodeId)) return true;
        return false;
    });

    if (parentId) {
        const parent = nextNodes[parentId];

        // Unlink
        if (parent.next === nodeId) {
            nextNodes[parentId] = { ...parent, next: targetNode.next };
        } else if (parent.bodyRootId === nodeId) {
            nextNodes[parentId] = { ...parent, bodyRootId: targetNode.next };
        } else if (parent.branches) {
            const branchIndex = parent.branches.findIndex(b => b.rootNodeId === nodeId);
            if (branchIndex !== -1) {
                const newBranches = [...parent.branches];
                newBranches[branchIndex] = {
                    ...newBranches[branchIndex],
                    rootNodeId: targetNode.next
                };
                nextNodes[parentId] = { ...parent, branches: newBranches };
            }
        }
    }

    // Clear target's next (it is now floating)
    nextNodes[nodeId] = { ...targetNode, next: undefined };

    return nextNodes;
};

// --- HELPER: Insert Node ---

export const insertNodeAtAnchor = (
    nodes: Record<string, FlowNode>,
    nodeId: string,
    target: AnchorMeta
): Record<string, FlowNode> => {
    let nextNodes = { ...nodes };
    const parentId = target.parentNodeId;

    if (!parentId || !nextNodes[parentId]) return nextNodes; // Invalid target

    const parent = nextNodes[parentId];
    const nodeToInsert = nextNodes[nodeId];

    if (!nodeToInsert) return nextNodes;

    // Logic based on Container Type
    if (target.containerType === 'main' || target.containerType === 'loop-exit') {
        const oldNextId = parent.next;

        // CRITICAL FIX: Ensure we don't create a self-cycle
        // If we update parent.next FIRST, then 'oldNextId' is lost if we re-read it.
        // But here we captured it in const variable.
        // WAIT. If valid: Parent -> OldNext.
        // We want: Parent -> NewNode -> OldNext

        // 1. Point Parent to New Node
        nextNodes[parentId] = { ...parent, next: nodeId };

        // 2. Point New Node to Old Next
        // Ensure NewNode.next is NOT NewNode (Self-Cycle check)
        if (oldNextId === nodeId) {
            console.error('Self-cycle attempt detected in insertNodeAtAnchor');
            nextNodes[nodeId] = { ...nodeToInsert, next: undefined };
        } else {
            nextNodes[nodeId] = { ...nodeToInsert, next: oldNextId };
        }
    }
    else if (target.containerType === 'branch') {
        // We need branchId to identify which branch
        if (!target.branchId) return nextNodes;

        const branchIndex = parent.branches?.findIndex(b => b.id === target.branchId);
        if (branchIndex !== undefined && branchIndex !== -1 && parent.branches) {
            const branch = parent.branches[branchIndex];
            const oldRoot = branch.rootNodeId;

            const newBranches = [...parent.branches];
            // Point branch root to New Node
            newBranches[branchIndex] = { ...branch, rootNodeId: nodeId };

            nextNodes[parentId] = { ...parent, branches: newBranches };

            // New Node points to Old Root (Push down)
            if (oldRoot) {
                nextNodes[nodeId] = { ...nodeToInsert, next: oldRoot };
            } else {
                // Branch was empty, New Node has no next (unless it already had one?)
                // Ensure next is undefined if it was fresh
                nextNodes[nodeId] = { ...nodeToInsert, next: undefined };
            }
        }
    }
    else if (target.containerType === 'loop-body') {
        const oldBody = parent.bodyRootId;
        nextNodes[parentId] = { ...parent, bodyRootId: nodeId };
        nextNodes[nodeId] = { ...nodeToInsert, next: oldBody };
    }

    return nextNodes;
};

// --- MAIN: Apply Intent ---

export const applyIntent = (
    currentNodes: Record<string, FlowNode>,
    currentRootId: string | undefined,
    intent: InteractionIntent
): { nodes: Record<string, FlowNode>; rootId: string | undefined } => {

    let nextNodes = { ...currentNodes };
    let nextRootId = currentRootId;

    if (!intent || !intent.type) {
        console.warn('applyIntent called with invalid intent:', intent);
        return { nodes: nextNodes, rootId: nextRootId };
    }

    if (intent.type === 'INSERT') {
        if (!intent.target) {
            console.error('INSERT intent missing specific target', intent);
            return { nodes: nextNodes, rootId: nextRootId };
        }
        const newNodeId = intent.tempId || crypto.randomUUID();
        const definition = useNodeCatalog.getState().definitions[intent.nodeType];
        const baseData: Record<string, any> = {};
        if (definition?.title) baseData.title = definition.title;
        if (definition?.description) baseData.description = definition.description;
        if (definition?.icon) baseData.icon = definition.icon;

        // Create Node
        if (!nextNodes[newNodeId]) {
            nextNodes[newNodeId] = {
                id: newNodeId,
                type: intent.nodeType,
                data: {
                    title: definition?.title ?? 'Node',
                    isPreview: intent.tempId ? true : false,
                    isNew: !intent.tempId,
                    ...baseData
                }
            };

            // Auto-populate structure from meta flow
            if (definition?.flow?.branches?.length) {
                nextNodes[newNodeId].branches = definition.flow.branches.map((b) => ({ ...b }));
            }
        }

        // Handle System Start / Root Injection
        if (intent.target.parentNodeId === 'system-start') {
            const oldRootId = nextRootId;
            // Set new node as Root
            nextRootId = newNodeId;
            // Link new node to old root (unless old root was implicit End)
            if (oldRootId) {
                nextNodes[newNodeId].next = oldRootId;
            }
        }
        else {
            // Normal Insert
            nextNodes = insertNodeAtAnchor(nextNodes, newNodeId, intent.target);
        }
    }
    else if (intent.type === 'MOVE') {
        // 1. Detach (Handle Root Case)
        if (nextRootId === intent.nodeId) {
            // Moving Root: What becomes new root?
            // Usually we detach, so Root becomes undefined temporarily?
            // Actually, if we detach Root, we must look at its successor?
            // Logic: Detach returns nodes. We need to check if Root changed.
            const n = nextNodes[intent.nodeId];
            if (n) {
                nextRootId = n.next; // New Root is the next node
            }
        }

        nextNodes = detachNode(nextNodes, intent.nodeId);

        // 2. Re-Attach
        if (intent.target.parentNodeId === 'system-start') {
            const oldRoot = nextRootId;
            nextRootId = intent.nodeId;
            const n = nextNodes[intent.nodeId];
            if (n) nextNodes[intent.nodeId] = { ...n, next: oldRoot };
        } else {
            nextNodes = insertNodeAtAnchor(nextNodes, intent.nodeId, intent.target);
        }
    }
    else if (intent.type === 'DELETE') {
        if (nextRootId === intent.nodeId) {
            const n = nextNodes[intent.nodeId];
            nextRootId = n?.next;
        }
        nextNodes = detachNode(nextNodes, intent.nodeId);
        delete nextNodes[intent.nodeId];
    }

    return { nodes: nextNodes, rootId: nextRootId };
};
