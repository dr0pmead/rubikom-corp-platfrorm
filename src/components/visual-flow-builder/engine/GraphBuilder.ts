import { FlowNode } from './LayoutEngine.types';
import { v4 as uuidv4 } from 'uuid';

// --- GRAPH MODEL ---
// This is the semantic graph, distinct from pure DSL and Layout
export type GraphNodeMap = Record<string, FlowNode>;

export interface GraphModel {
    nodes: GraphNodeMap;
    // We could add explicit edges array here if we wanted to fully normalize,
    // but Node-Map style is consistent with current engine.
    entryNodeId: string;
}

// --- BUILDER ---

export const buildGraph = (
    dslNodes: Record<string, FlowNode>,
    dslRootId?: string
): GraphModel => {
    // 1. Shallow Copy ALL Nodes (Preserve DSL island connectivity context)
    const graphNodes: GraphNodeMap = {};
    Object.keys(dslNodes).forEach(key => {
        graphNodes[key] = { ...dslNodes[key] };
    });

    // 2. SYSTEM START
    const systemStartId = 'system-start';
    const systemEndId = 'system-end'; // Defined once, used once (ideally)

    const hasRoot = dslRootId && graphNodes[dslRootId];

    // Check if Root is ALREADY a start node (prevent duplication)
    const rootIsStart = hasRoot && graphNodes[dslRootId].type === 'start';

    let entryNodeId = systemStartId;

    if (rootIsStart) {
        // Reuse existing Start Node as System Start
        entryNodeId = dslRootId;
        // Ensure its data marks it as system if needed, or trust user data? 
        // Trusted.
    } else {
        // Inject Synthetic Start
        graphNodes[systemStartId] = {
            id: systemStartId,
            type: 'start',
            next: hasRoot ? dslRootId : undefined, // Points to Logic Root
            data: { title: 'Start', isSystem: true }
        };
    }

    // 3. SYSTEM END (Always exists as the Global Sink)
    graphNodes[systemEndId] = {
        id: systemEndId,
        type: 'end',
        data: { title: 'End', isSystem: true }
    };

    // 4. MAIN TRUNK TRACING
    // Goal: Find the end of the MAIN chain and attach System End there.
    // Rule: Branches merge back to Main Trunk. Nodes inside branches do NOT touch System End.

    if (hasRoot) {
        let currId: string | undefined = dslRootId;
        const visited = new Set<string>();

        while (currId && graphNodes[currId]) {
            if (visited.has(currId)) break; // Cycle protection
            visited.add(currId);

            const node = graphNodes[currId];

            // If we are at the end of the chain...
            if (!node.next) {
                // ...Attach System End
                node.next = systemEndId;
                break;
            }

            // Continue traversing the MAIN line
            currId = node.next;
        }
    } else {
        // Empty Graph: Start -> End
        graphNodes[systemStartId].next = systemEndId;
    }

    return {
        nodes: graphNodes,
        entryNodeId: entryNodeId
    };
};
