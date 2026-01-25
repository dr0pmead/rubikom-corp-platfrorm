
"use client";

import React, { useCallback, useMemo } from 'react';
import {
    ReactFlow,
    Background,
    useNodesState,
    useEdgesState,
    addEdge,
    Connection,
    Edge,
    Node,
    ReactFlowProps,
    Panel,
    ReactFlowProvider,
    useReactFlow
} from '@xyflow/react';

import '@xyflow/react/dist/style.css';
import { ActionSidebar } from './components/ActionSidebar';
import { useAutoLayout } from './hooks/useAutoLayout';
import { StartNode } from './components/StartNode';
import { EndNode } from './components/EndNode';
import { WorkflowEdge } from './components/WorkflowEdge';

interface NodeEditorProps extends ReactFlowProps {
    initialNodes?: Node[];
    initialEdges?: Edge[];
    onSave?: (nodes: Node[], edges: Edge[]) => void;
    headerContent?: React.ReactNode;
}

const NodeEditorContent = ({
    initialNodes = [],
    initialEdges = [],
    nodeTypes,
    children,
    ...props
}: NodeEditorProps) => {
    const { screenToFlowPosition, getEdge } = useReactFlow();
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
    const { onLayout } = useAutoLayout('TB');

    // Memoize custom types
    const finalNodeTypes = useMemo(() => ({
        ...nodeTypes,
        start: StartNode,
        end: EndNode
    }), [nodeTypes]);

    const finalEdgeTypes = useMemo(() => ({
        workflow: WorkflowEdge
    }), []);

    const onConnect = useCallback(
        (params: Connection) => setEdges((eds) => addEdge({ ...params, type: 'workflow' }, eds)),
        [setEdges],
    );

    const onDragOver = useCallback((event: React.DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    const onDrop = useCallback(
        (event: React.DragEvent) => {
            event.preventDefault();
            const type = event.dataTransfer.getData('application/reactflow');
            const label = event.dataTransfer.getData('application/reactflow-label');

            if (typeof type === 'undefined' || !type) {
                return;
            }

            // Check if dropped on an edge drop zone
            let edgeId: string | null = null;
            const target = event.target as HTMLElement;
            const dropZone = target.closest('[data-role="edge-drop-zone"]');

            if (dropZone) {
                edgeId = dropZone.getAttribute('data-edge-id');
            }

            const newNodeId = Math.random().toString();
            // Default position (0,0), let layout handle it
            const newNode: Node = {
                id: newNodeId,
                type,
                position: { x: 0, y: 0 },
                data: { label: label || `${type} node` },
            };

            if (edgeId) {
                const oldEdge = getEdge(edgeId);
                if (oldEdge) {
                    // 1. Add new node
                    setNodes((nds) => nds.concat(newNode));

                    // 2. Replace old edge with two new edges
                    setEdges((eds) => {
                        const filtered = eds.filter(e => e.id !== edgeId);
                        const newEdge1: Edge = {
                            id: `${oldEdge.source}-${newNodeId}`,
                            source: oldEdge.source,
                            target: newNodeId,
                            type: 'workflow',
                            style: { stroke: '#71717A', strokeWidth: 2 }
                        };
                        const newEdge2: Edge = {
                            id: `${newNodeId}-${oldEdge.target}`,
                            source: newNodeId,
                            target: oldEdge.target,
                            type: 'workflow',
                            style: { stroke: '#71717A', strokeWidth: 2 }
                        };
                        return [...filtered, newEdge1, newEdge2];
                    });
                }
            } else {
                // FORBIDDEN: Drop on canvas is disabled for strict vertical layout
                return;
            }

            // Trigger layout
            setTimeout(() => onLayout(), 50);
        },
        [screenToFlowPosition, setNodes, setEdges, onLayout, getEdge],
    );

    // Initial Layout if nodes exist
    React.useEffect(() => {
        if (nodes.length > 0) {
            onLayout();
        }
    }, [nodes.length === 0]);

    return (
        <div className="w-full h-full min-h-[600px] flex bg-zinc-950 overflow-hidden">
            {/* Main Canvas */}
            <div className="flex-1 relative h-full group">
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    nodeTypes={finalNodeTypes}
                    edgeTypes={finalEdgeTypes}
                    onDragOver={onDragOver}
                    onDrop={onDrop}
                    fitView
                    nodesDraggable={false} // LOCKED
                    nodesConnectable={false} // LOCKED
                    elementsSelectable={true}
                    className="bg-zinc-950"
                    style={{ backgroundColor: '#18181B' }}
                    defaultEdgeOptions={{
                        type: 'workflow',
                        animated: false,
                        style: { stroke: '#71717A', strokeWidth: 2 }
                    }}
                    proOptions={{ hideAttribution: true }}
                    {...props}
                >
                    <Background color="#333" gap={20} size={1} className="opacity-50" />
                    {children}
                </ReactFlow>
            </div>

            {/* Right Sidebar */}
            <ActionSidebar />
        </div>
    );
}

export function NodeEditor(props: NodeEditorProps) {
    return (
        <ReactFlowProvider>
            <NodeEditorContent {...props} />
        </ReactFlowProvider>
    );
}
