
import { useEffect, useCallback } from 'react';
import {
    useReactFlow,
    useNodesInitialized,
    useStore,
    type ReactFlowState,
} from '@xyflow/react';
import dagre from 'dagre';

// Configuration for Dagre
const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 300;
const nodeHeight = 80; // Estimated height, Dagre uses this for spacing

export function useAutoLayout(direction = 'TB') {
    const { getNodes, getEdges, setNodes, setEdges, fitView } = useReactFlow();
    const nodesInitialized = useNodesInitialized();

    // Only trigger layout when nodes/edges change length or connection
    // Ideally we want to trigger this on every change, but for perf maybe debounce.
    // For "Strict" mode, we might just force it on initial load and drag-end?
    // Let's create a function to call manually.

    const onLayout = useCallback((options?: { direction?: string }) => {
        const nodes = getNodes();
        const edges = getEdges();

        const layoutDirection = options?.direction || direction;

        dagreGraph.setGraph({ rankdir: layoutDirection });

        nodes.forEach((node) => {
            // If we had dynamic dimensions, we'd use them here.
            // For now, assume BaseNode size or use measured dimensions if available.
            dagreGraph.setNode(node.id, { width: node.measured?.width || nodeWidth, height: node.measured?.height || nodeHeight });
        });

        edges.forEach((edge) => {
            dagreGraph.setEdge(edge.source, edge.target);
        });

        dagre.layout(dagreGraph);

        const layoutedNodes = nodes.map((node) => {
            const nodeWithPosition = dagreGraph.node(node.id);

            // Shift to center anchor if needed, but react flow uses top-left.
            // Dagre gives center coordinates.
            const x = nodeWithPosition.x - (node.measured?.width || nodeWidth) / 2;
            const y = nodeWithPosition.y - (node.measured?.height || nodeHeight) / 2;

            return {
                ...node,
                position: { x, y },
            };
        });

        setNodes(layoutedNodes);

        window.requestAnimationFrame(() => {
            fitView({ duration: 400 });
        });
    }, [getNodes, getEdges, setNodes, fitView, direction]);

    return { onLayout };
}
