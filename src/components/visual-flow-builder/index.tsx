'use client';

import React, { useState, useCallback } from 'react';
import { CollapsibleSidebar } from './components/CollapsibleSidebar';
import { FlowCanvas } from './components/FlowCanvas';
import { useFlowStore } from './store';
import { SettingsDrawer } from './components/SettingsDrawer';
import { DragProxy } from './components/DragProxy';
import { FlowNode } from './types';

// We might want a context for "Open Settings" if it's deep in the tree, 
// but for now passing callbacks or using store is fine.
// Actually, VisualRenderer -> NodeCard -> (onSettings) -> FlowCanvas -> Here.

import { useInteractionEngine } from './hooks/useInteractionEngine';
import { calculateLayout } from './engine/LayoutEngine';
import { buildGraph } from './engine/GraphBuilder';
import { useRenderState } from './hooks/useRenderState';

export const VisualFlowBuilder = () => {
    const { nodes, rootId, updateNodeData } = useFlowStore();

    // 1. Calculate Layout (Root Level)
    const currentLayout = React.useMemo(() => {
        // Transform Raw Store -> Semantic Graph (with Start/End)
        const semanticGraph = buildGraph(nodes, rootId);
        const layout = calculateLayout(semanticGraph.entryNodeId, semanticGraph.nodes);
        console.log('[VisualFlowBuilder] Layout Calculated. Anchors:', layout.anchors.length);
        return layout;
    }, [nodes, rootId]);

    // 2. Initialize Engine (Shared State)
    const engine = useInteractionEngine(currentLayout);

    // 3. Render State (Animation System)
    // Dependent ONLY on finalLayout (not viewport)
    const renderState = useRenderState(engine.finalLayout);

    const [selectedNode, setSelectedNode] = useState<FlowNode | null>(null);

    return (
        <div className="w-full h-screen bg-[#f5f5f5] dark:bg-background text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans relative">

            {/* 1. Main Canvas */}
            <div className="absolute inset-0 z-0">
                <FlowCanvas engine={engine} renderState={renderState} />
            </div>

            {/* 2. Sidebar (Palette) */}
            <div className="absolute right-6 top-6 bottom-6 z-20 flex flex-col pointer-events-none">
                <CollapsibleSidebar onDragStart={engine.startDragPalette} />
            </div>

            {/* 3. Settings Drawer */}
            <SettingsDrawer
                isOpen={!!selectedNode}
                node={selectedNode}
                onClose={() => setSelectedNode(null)}
                onUpdate={updateNodeData}
            />

            {/* 4. Global Drag Layer (z-50) */}
            <DragProxy interactionState={engine.interactionState} />
        </div>
    );
};

