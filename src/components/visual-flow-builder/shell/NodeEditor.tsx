'use client';

import React, { useMemo, useState, useRef } from 'react';
import { motion, useMotionValue, useDragControls } from 'framer-motion';
import { NodeEditorProps, NodeEditorCommands } from './NodeEditor.types';
import { DragProvider } from '../context/DragContext';
import { SwapProvider } from '../context/SwapContext';
import { VisualRenderer } from '../components/VisualRenderer';
import { AnchorLayer } from '../components/layers/AnchorLayer';

// Internal content component now handles the imperative logic
const NodeEditorContent = ({
    graph,
    nodeRegistry,
    layoutEngine,
    interaction = { allowPanZoom: true, allowMoveNodes: true },
    renderConfig = { showGrid: true },
    events,
    forwardedRef,
    children
}: NodeEditorProps & { forwardedRef: React.Ref<NodeEditorCommands> }) => {

    // 1. STATE (Visual Only)
    const [zoom, setZoom] = useState(1);
    const containerRef = useRef<HTMLDivElement>(null);
    const x = useMotionValue(0); // Camera X
    const y = useMotionValue(0); // Camera Y
    const dragControls = useDragControls();

    // 2. EXTERNAL DRAG STATE (Ghost Node)
    const [externalDrag, setExternalDrag] = useState<{ kind: string, x: number, y: number } | null>(null);

    // 3. LAYOUT CALCULATION
    const layout = useMemo(() => {
        return layoutEngine.calculate(graph, nodeRegistry);
    }, [graph, nodeRegistry, layoutEngine]);

    // 4. IMPERATIVE API
    React.useImperativeHandle(forwardedRef, () => ({
        createNode: (params) => {
            events?.onNodeAdd?.(params.kind);
        },
        startCreateDrag: (params) => {
            // Start listening to global pointer move to update ghost
            setExternalDrag({ kind: params.kind, x: params.pointer.x, y: params.pointer.y });
        },
        selectNode: (nodeId) => {
            events?.onNodeSelect?.(nodeId);
        }
    }));

    // 5. GLOBAL POINTER HANDLING FOR EXTERNAL DRAG
    React.useEffect(() => {
        if (!externalDrag) return;

        const onPointerMove = (e: PointerEvent) => {
            // Update ghost position
            setExternalDrag(prev => prev ? { ...prev, x: e.clientX, y: e.clientY } : null);
        };

        const onPointerUp = (e: PointerEvent) => {
            // Logic to determine drop:
            // If dropped on Canvas, we trigger Add.
            if (containerRef.current?.contains(e.target as Node)) {
                events?.onNodeAdd?.(externalDrag.kind);
            }
            setExternalDrag(null);
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        return () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
        };
    }, [externalDrag, events]);


    // 6. INTERNAL HANDLERS
    const handleWheel = (e: React.WheelEvent) => {
        if (!interaction.allowPanZoom) return;
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = -e.deltaY * 0.001;
            setZoom(prev => Math.min(Math.max(prev + delta, 0.4), 2));
        }
    };

    const handleCanvasPointerDown = (e: React.PointerEvent) => {
        if ((e.target as HTMLElement).closest('.pointer-events-auto')) return;

        events?.onCanvasClick?.();

        if (interaction.allowPanZoom) {
            dragControls.start(e);
        }
    };

    const handleSlotClick = (anchor: any) => {
        // Pass full anchor data
        events?.onSlotClick?.(anchor.id, anchor);
    };

    const handleNodePointerDown = (nodeId: string, pointer: any, offset: any) => {
        events?.onNodeSelect?.(nodeId);
    };

    return (
        <div
            ref={containerRef}
            className="w-full h-full bg-[#f5f5f5] dark:bg-zinc-950 relative overflow-hidden touch-none select-none"
            onWheel={handleWheel}
            onPointerDown={handleCanvasPointerDown}
            style={{ cursor: interaction.allowPanZoom ? 'grab' : 'default' }}
        >
            <motion.div
                className="absolute top-0 left-0 w-full h-full will-change-transform transform-gpu"
                drag={interaction.allowPanZoom}
                dragControls={dragControls}
                dragListener={false}
                dragMomentum={true}
                style={{ x, y, scale: zoom }}
            >
                {renderConfig.showGrid && (
                    <div
                        className="absolute inset-[-10000px] opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
                        style={{
                            backgroundImage: 'radial-gradient(circle, #888888 1px, transparent 1px)',
                            backgroundSize: '24px 24px'
                        }}
                    />
                )}

                <VisualRenderer
                    layoutResult={layout as any}
                    onNodePointerDown={handleNodePointerDown}
                />

                {layout.anchors && (
                    <AnchorLayer
                        anchors={layout.anchors as any}
                        onSlotClick={handleSlotClick}
                    />
                )}

                {children}

            </motion.div>

            {/* GHOST NODE (Screen Space / Overlay) */}
            {externalDrag && (
                <div
                    className="fixed pointer-events-none z-[9999]"
                    style={{
                        left: externalDrag.x,
                        top: externalDrag.y,
                        transform: 'translate(-50%, -50%)'
                    }}
                >
                    <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-xl rounded-xl p-4 opacity-90 scale-100 flex items-center gap-3">
                        <span className="font-semibold text-sm">{nodeRegistry[externalDrag.kind]?.label || externalDrag.kind}</span>
                    </div>
                </div>
            )}

            {/* DEBUG HUD */}
            <div className="absolute bottom-4 right-4 text-[10px] text-zinc-400 font-mono pointer-events-none select-none bg-white/50 dark:bg-black/50 px-2 py-1 rounded backdrop-blur-sm">
                Nodes: {layout.visualNodes.length} | Zoom: {Math.round(zoom * 100)}%
            </div>
        </div>
    );
};

// --- WRAPPER (Providers) ---
export const NodeEditor = React.forwardRef<NodeEditorCommands, NodeEditorProps>((props, ref) => {
    return (
        <DragProvider>
            <SwapProvider>
                <NodeEditorContent {...props} forwardedRef={ref} />
            </SwapProvider>
        </DragProvider>
    );
});
