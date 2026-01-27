import { ILayoutEngine, Graph, NodeRegistry, LayoutResult } from './NodeEditor.types';
import { calculateLayout } from '../engine/LayoutEngine';
import { buildGraph } from '../engine/GraphBuilder';
import { FlowNode } from '../types';

// Adapts the specific "Flow" build+layout process to the generic interface
export const FlowLayoutAdapter: ILayoutEngine = {
    calculate: (graph: Graph, registry: NodeRegistry): LayoutResult => {

        // 1. Convert Generic Graph -> Flow Graph
        // In our case, the 'store' nodes are already FlowNodes.
        // We assume graph.nodes IS Record<string, FlowNode>
        const nodes = graph.nodes as Record<string, FlowNode>;
        const rootId = graph.rootId;

        // 2. Build Semantic Graph (Inject System Nodes)
        const semanticGraph = buildGraph(nodes, rootId);

        // 3. Calculate Layout
        // LayoutEngine returns exactly what NodeEditor Shell supports (VisualNode[])
        const layoutResult = calculateLayout(semanticGraph.entryNodeId, semanticGraph.nodes);

        return {
            visualNodes: layoutResult.visualNodes.map(n => ({
                ...n,
                kind: n.type // Map 'type' to 'kind' generic
            })),
            routes: layoutResult.routes,
            buses: layoutResult.buses,
            anchors: layoutResult.anchors,
            viewport: { width: 0, height: 0 } // Computed by calc?
        };
    }
};
