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

import { EditorMode, EditorExtensions } from './types';

// --- PROPS ---
export interface NodeEditorProps {
    mode: EditorMode;
    extensions?: EditorExtensions;
    // initialGraph?: GraphModel; (TODO in future)
}

export const NodeEditor = ({ mode = 'workflow', extensions }: NodeEditorProps) => {
    const { nodes, rootId, updateNodeData, configureEditor, extensions: activeExtensions } = useFlowStore();

    // 1. Initialize Configuration on Mount/Change
    React.useEffect(() => {
        configureEditor(mode, extensions);
    }, [mode, extensions]);

    // 2. Calculate Layout (Root Level)
    const currentLayout = React.useMemo(() => {
        return calculateLayout(rootId, nodes);
    }, [nodes, rootId]);

    // 3. Initialize Engine (Shared State)
    const engine = useInteractionEngine(currentLayout);

    const [selectedNode, setSelectedNode] = useState<FlowNode | null>(null);

    return (
        <div className="w-full h-screen bg-[#f5f5f5] dark:bg-background text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans relative">

            {/* 1. Main Canvas */}
            <div className="absolute inset-0 z-0">
                <FlowCanvas engine={engine} />
            </div>

            {/* 2. Sidebar (Palette) - Extension Controlled */}
            {activeExtensions.palette && (
                <div className="absolute right-6 top-6 z-20 flex flex-col pointer-events-none h-auto pb-6">
                    <CollapsibleSidebar onDragStart={engine.startDragPalette} />
                </div>
            )}

            {/* 3. Settings Drawer - Extension Controlled */}
            {activeExtensions.settings && (
                <SettingsDrawer
                    isOpen={!!selectedNode}
                    node={selectedNode}
                    onClose={() => setSelectedNode(null)}
                    onUpdate={updateNodeData}
                />
            )}

            {/* 4. Global Drag Layer (z-50) */}
            <DragProxy interactionState={engine.interactionState} />
        </div>
    );
};

export const VisualFlowBuilder = NodeEditor;

