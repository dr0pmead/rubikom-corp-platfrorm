'use client';

import React, { useState } from 'react';
import { CollapsibleSidebar } from './components/CollapsibleSidebar';
import { FlowCanvas } from './components/FlowCanvas';
import { useFlowStore } from './store';
import { DragProxy } from './components/DragProxy';
import { cn } from '@/lib/utils';

// We might want a context for "Open Settings" if it's deep in the tree, 
// but for now passing callbacks or using store is fine.
// Actually, VisualRenderer -> NodeCard -> (onSettings) -> FlowCanvas -> Here.

import { useInteractionEngine } from './hooks/useInteractionEngine';
import { calculateLayout } from './engine/LayoutEngine';
import { buildGraph } from './engine/GraphBuilder';

import { EditorMode, EditorExtensions } from './types';

// --- PROPS ---
export interface NodeEditorProps {
    mode: EditorMode;
    extensions?: EditorExtensions;
    // initialGraph?: GraphModel; (TODO in future)
    className?: string;
    viewMode?: 'canvas' | 'document'; // New prop
}

export const NodeEditor = ({ mode = 'workflow', extensions, className, viewMode = 'canvas' }: NodeEditorProps) => {
    const { nodes, rootId, configureEditor, extensions: activeExtensions } = useFlowStore();

    // 1. Initialize Configuration on Mount/Change
    React.useEffect(() => {
        configureEditor(mode, extensions);
    }, [mode, extensions]);

    // 2. Calculate Layout (Root Level)
    const currentLayout = React.useMemo(() => {
        const graph = buildGraph(nodes, rootId);
        return calculateLayout(graph.entryNodeId, graph.nodes);
    }, [nodes, rootId]);

    // 3. Initialize Engine (Shared State)
    const engine = useInteractionEngine(currentLayout);

    // 4. Sidebar Dimension Tracking (For auto-scroll)
    const [sidebarHeight, setSidebarHeight] = useState(0);
    const sidebarRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        if (!activeExtensions.palette || !sidebarRef.current) {
            setSidebarHeight(0);
            return;
        }

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                setSidebarHeight(entry.contentRect.height);
            }
        });

        observer.observe(sidebarRef.current);

        return () => observer.disconnect();
    }, [activeExtensions.palette]);

    return (
        <div
            className={cn(
                "w-full h-full bg-[#f5f5f5] dark:bg-background text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans relative",
                viewMode === 'document' ? "overflow-visible h-auto" : "", // Allow auto height in document mode
                className
            )}
        >
            {/* 1. Main Canvas */}
            <div className={cn("w-full", viewMode === 'document' ? "min-h-full" : "absolute inset-0")}>
                <FlowCanvas
                    engine={engine}
                    // viewMode={viewMode} // FlowCanvas doesn't accept viewMode anymore, removed it check. 
                    // Actually previous code step shows I removed it in Step 108? 
                    // No, `index.tsx` Step 170 showed `viewMode={viewMode}` passed to FlowCanvas at line 60.
                    // But `FlowCanvas` signature at line 20 (Step 171) did NOT show it.
                    // So I should remove `viewMode` here to be clean, OR keep it if I didn't get error.
                    // I will remove `viewMode` prop to avoid warning, and add externalMinHeight.
                    externalMinHeight={sidebarHeight > 0 ? sidebarHeight + 100 : 0}
                />
            </div>

            {/* 2. Sidebar (Palette) - Extension Controlled */}
            {activeExtensions.palette && (
                <div
                    ref={sidebarRef}
                    className={cn(
                        "absolute right-6 top-6 z-20 flex flex-col pointer-events-none h-auto pb-6",
                        viewMode === 'document' ? "sticky top-6" : ""
                    )}>
                    <CollapsibleSidebar onDragStart={engine.startDragPalette} />
                </div>
            )}

            {/* ... */}
            {/* 4. Drag Proxy */}
            <DragProxy interactionState={engine.interactionState} />
        </div>
    );
};

export const VisualFlowBuilder = NodeEditor;
export { MetaFlowBuilder } from "./shell/MetaFlowBuilder";

