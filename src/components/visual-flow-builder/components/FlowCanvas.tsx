'use client';

import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useVelocity, useDragControls, animate, useTransform } from 'framer-motion';
import { VisualRenderer } from './VisualRenderer';
import { InteractionLayer } from './InteractionLayer';
import { useInteractionEngine } from '../hooks/useInteractionEngine';
import { calculateLayout } from '../engine/LayoutEngine';
import { useFlowStore } from '../store';
import { RenderStateManager } from '../engine/RenderStateManager';

import { NodeSettingsDrawer } from './settings/NodeSettingsDrawer';
import { ContextNodeMenu } from './ContextNodeMenu';
import { SelectionOverlay } from './SelectionOverlay';
import { cn } from '@/lib/utils';

// Helper for clamping
const clamp = (val: number, min: number, max: number) => Math.min(Math.max(val, min), max);

export const FlowCanvas = ({ engine }: { engine: any }) => {

    const contentRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [constraints, setConstraints] = useState({ left: -2000, right: 2000, top: -2000, bottom: 2000 });
    const [settingsNodeId, setSettingsNodeId] = useState<string | null>(null);

    // 1. MOTION VALUES & CONTROLS (Must be declared before useTransform)
    const dragControls = useDragControls();
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const zoom = useMotionValue(1); // 1. STATE: Zoom is now a MotionValue for smooth animation
    const velocityX = useVelocity(x);
    const velocityY = useVelocity(y);

    // 2. STATE
    const [contextMenu, setContextMenu] = useState<{ slot: any } | null>(null);
    const [zoomState, setZoomState] = useState(1);

    const handleSlotClick = (e: React.MouseEvent, slot: any) => {
        // e.stopPropagation(); // Handled in InteractionLayer?
        setContextMenu({ slot });
    };

    const isDraggingRef = useRef(false);

    // Close on any interaction (Click, Pan, Zoom)
    // Close only on external clicks (Canvas Area) - Allow Pan/Zoom to keep menu open
    useEffect(() => {
        if (!contextMenu) return;

        const closeMenu = () => {
            // If we just finished dragging, ignore the click
            if (isDraggingRef.current) return;
            setContextMenu(null);
        };

        window.addEventListener('click', closeMenu);

        return () => {
            window.removeEventListener('click', closeMenu);
        };
    }, [contextMenu]);





    // Keyboard Shortcuts (Delete to remove selection, Escape to clear)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const activeEl = document.activeElement;
            const isInput = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA' || activeEl?.isContentEditable;

            if (isInput) return;

            // DELETE / BACKSPACE
            if (e.key === 'Delete' || e.key === 'Backspace') {
                const selectedIds = useFlowStore.getState().selectedNodeIds;
                if (selectedIds.length > 0) {
                    selectedIds.forEach(id => useFlowStore.getState().deleteNode(id));
                    useFlowStore.getState().clearSelection();
                }
            }

            // ESCAPE -> Clear Selection
            if (e.key === 'Escape') {
                useFlowStore.getState().clearSelection();
                // Also close context menu or settings if open? 
                // Settings is managed by settingsNodeId props.
                setSettingsNodeId(null);
                setContextMenu(null);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);


    const updateConstraints = () => {
        // PERF FIX: Do not update constraints while dragging/interacting
        // This prevents "dancing" caused by changing dragConstraints while a node is moving
        if (engine.interactionState.mode !== 'IDLE') return;

        if (!containerRef.current || !contentRef.current) return;

        const viewport = containerRef.current.getBoundingClientRect();
        const nodes = contentRef.current.querySelectorAll('.flow-node-entity');

        if (nodes.length === 0) return;

        // Current Pan
        const currentX = x.get();
        const currentY = y.get();

        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        nodes.forEach(node => {
            const rect = node.getBoundingClientRect();

            // Screen -> Local
            const localLeft = rect.left - viewport.left - currentX;
            const localTop = rect.top - viewport.top - currentY;

            minX = Math.min(minX, localLeft);
            minY = Math.min(minY, localTop);
            maxX = Math.max(maxX, localLeft + rect.width);
            maxY = Math.max(maxY, localTop + rect.height);
        });

        const margin = 300;

        setConstraints({
            left: -(maxX - margin),
            right: (viewport.width - minX) - margin,
            top: -(maxY - margin),
            bottom: (viewport.height - minY) - margin
        });
    };

    // --- ZOOM LOGIC (FIGMA STYLE) ---
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const onWheel = (e: WheelEvent) => {
            e.preventDefault();

            // INCREASED SENSITIVITY (x2)
            // INCREASED SENSITIVITY (x2)
            const ZOOM_SENSITIVITY = 0.002;
            const MIN_ZOOM = 0.5;  // Limited "Zoom Out"
            const MAX_ZOOM = 1.1;  // Tighter "Zoom In" limit (was 2.0)

            const currentZoom = zoom.get();
            const delta = -e.deltaY * ZOOM_SENSITIVITY;
            const nextZoom = clamp(currentZoom + delta, MIN_ZOOM, MAX_ZOOM);

            if (nextZoom === currentZoom) return;

            const rect = container.getBoundingClientRect();

            // 2. DIRECTION-DEPENDENT PIVOT
            const isZoomIn = delta > 0;

            const pivotX = isZoomIn
                ? e.clientX - rect.left    // Zoom In -> Cursor
                : rect.width / 2;          // Zoom Out -> CenterViewport

            const pivotY = isZoomIn
                ? e.clientY - rect.top     // Zoom In -> Cursor
                : rect.height / 2;         // Zoom Out -> CenterViewport

            const currentX = x.get();
            const currentY = y.get();

            // 3. MATH INVARIANT (Standard Top-Left Origin)
            // With transformOrigin: '0 0', the visual position is exactly (pan + x*scale)
            // worldX = (pivotX - panX) / scale

            const worldX = (pivotX - currentX) / currentZoom;
            const worldY = (pivotY - currentY) / currentZoom;

            // nextPanX = pivotX - (worldX * nextScale)
            const nextPanX = pivotX - (worldX * nextZoom);
            const nextPanY = pivotY - (worldY * nextZoom);

            // 4. ANIMATION (Enhanced Inertia)
            // Lower stiffness/damping = "Heavier", smoother feel
            const transition = { type: 'spring', stiffness: 200, damping: 25 };

            animate(x, nextPanX, transition);
            animate(y, nextPanY, transition);
            animate(zoom, nextZoom, transition);
        };

        // Important: passive: false
        container.addEventListener('wheel', onWheel, { passive: false });

        return () => {
            container.removeEventListener('wheel', onWheel);
        };
    }, []);

    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        updateConstraints();
        const interval = setInterval(updateConstraints, 1000);
        window.addEventListener('resize', updateConstraints);

        // AUTO-CENTER LOGIC
        if (containerRef.current) {
            const viewport = containerRef.current.getBoundingClientRect();

            // With Center Origin, (0,0) translation puts component's center at viewport center?
            // No, translation moves the element.
            // If we want (0,0) World to be at Viewport Center:
            // EffPan = ViewportCenter.
            // x + CenterX*(1-1) = ViewportCenter
            // x = ViewportCenter.
            // So setting x to Center is still correct for initial 1.0 zoom.

            const centerX = viewport.width / 2;
            const centerY = viewport.height / 2;

            x.set(centerX);
            y.set(centerY);
            // zoom is already 1 by default
        }

        requestAnimationFrame(() => setIsReady(true));

        return () => {
            window.removeEventListener('resize', updateConstraints);
            clearInterval(interval);
        };
    }, []);

    // --- GLOBAL POINTER HANDLING ---
    useEffect(() => {
        if (engine.interactionState.mode === 'IDLE') return;

        const onPointerMove = (e: PointerEvent) => {
            if (!contentRef.current) return;

            // CORRECT COORDINATE TRANSFORMATION (Standard Top-Left Origin)
            // 1. Get container rect (Viewport)
            const rect = containerRef.current.getBoundingClientRect();

            // 2. Calculate Screen Coordinates relative to Viewport
            const screenX = e.clientX - rect.left;
            const screenY = e.clientY - rect.top;

            // 3. Get Current Transform State (Top-Left Origin)
            const currentZoom = zoom.get();
            const currentPanX = x.get();
            const currentPanY = y.get();

            // 4. Transform Screen -> World
            // With origin-0, world = (screen - pan) / zoom
            const worldX = (screenX - currentPanX) / currentZoom;
            const worldY = (screenY - currentPanY) / currentZoom;

            engine.handleMove(worldX, worldY, e.clientX, e.clientY, engine.finalLayout.anchors);
        };

        const onPointerUp = (e: PointerEvent) => {
            engine.commit();
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('mouseup', onPointerUp);

        return () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('mouseup', onPointerUp);
        };
    }, [engine.interactionState.mode, engine.handleMove, engine.commit]);

    // --- SYNC INTERACTION STATE TO STORE (Global Hover Block) ---
    useEffect(() => {
        const isDragging = engine.interactionState.mode !== 'IDLE';
        useFlowStore.getState().setIsDragging(isDragging);
    }, [engine.interactionState.mode]);

    // --- RENDER STATE MANAGER INTEGRATION ---
    // We compute the RenderState here to bridge the gap between LayoutEngine (Logic) and VisualRenderer (UI)
    const [renderState, setRenderState] = useState<import('../engine/RenderState.types').RenderState>({
        nodes: new Map(),
        edges: new Map(),
        paths: new Map()
    });

    // We use a ref to track previous state for transitions
    const prevRenderStateRef = useRef<import('../engine/RenderState.types').RenderState | null>(null);

    // Compute RenderState whenever finalLayout changes
    useEffect(() => {
        const rs = RenderStateManager.compute(
            prevRenderStateRef.current,
            engine.finalLayout,
            { type: 'move' } // Context is simplified for now
        );
        prevRenderStateRef.current = rs;
        setRenderState(rs);
    }, [engine.finalLayout]);


    return (
        <div
            ref={containerRef}
            className={cn(
                "w-full h-full bg-[#f5f5f5] dark:bg-background relative overflow-hidden touch-none select-none",
                engine.interactionState.mode === 'IDLE' ? "cursor-default pointer-events-auto" : "cursor-grabbing"
            )}
            onPointerDown={(e) => {
                // If interacting with nodes, let them handle it
                if ((e.target as HTMLElement).closest('.flow-node-entity')) return;

                // CHECK MODE:
                // Ctrl or Command + Drag = SELECTION
                // Left Click default = PAN (DragControls)

                const isSelection = e.ctrlKey || e.metaKey;

                if (isSelection) {
                    // Start Box Selection
                    // 1. Get container rect
                    const rect = containerRef.current!.getBoundingClientRect();
                    // 2. Relative to container
                    const screenX = e.clientX - rect.left;
                    const screenY = e.clientY - rect.top;
                    // 3. World
                    const currentZoom = zoom.get();
                    const currentPanX = x.get();
                    const currentPanY = y.get();

                    const worldX = (screenX - currentPanX) / currentZoom;
                    const worldY = (screenY - currentPanY) / currentZoom;

                    engine.startSelection({ x: worldX, y: worldY });
                }

                // If NOT selecting, we default to Pan (unless otherwise intercepted)
                // Actually we just want the opposite:
                const isPan = !isSelection;

                if (isPan) {
                    dragControls.start(e);

                    // DESELECT if simple click on canvas?
                    // We only know it's a click if no drag happens.
                    // But here we are at PointerDown.
                    // Let's rely on standard behavior:
                    // If simply Left Click (Pan) but we don't move much -> It's a click.
                    // BUT for "Canvas Click -> Deselect", we can do it on Click/MouseUp event on Window if no drag occurred.

                    // Actually, easiest way: if we start a pan without Shift, we might be clicking empty space.
                    // If we want "Click Empty Space = Deselect":
                    // We can check e.button === 0 (Left).
                    if (e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
                        useFlowStore.getState().clearSelection();
                    }

                }
            }}
        >
            <motion.div
                ref={contentRef}
                className="absolute top-0 left-0 w-full h-full will-change-transform"

                drag
                dragControls={dragControls}
                dragListener={false}

                dragConstraints={constraints}
                dragElastic={0.2}
                dragMomentum={true}
                onDragStart={() => { isDraggingRef.current = true; }}
                onDragEnd={() => { setTimeout(() => { isDraggingRef.current = false; }, 50); }}

                // Link MotionValues directly
                // CRITICAL: origin-0 forces scale to pivot around top-left (0,0) of the content layer.
                // This aligns with our standard math: worldX = (screenX - panX) / scale
                style={{ x, y, scale: zoom, opacity: isReady ? 1 : 0, transformOrigin: '0 0' }}
                className="absolute top-0 left-0 w-0 h-0 overflow-visible will-change-transform z-10"
            >
                {/* Visual Grid */}
                <div
                    className="absolute inset-[-10000px] opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
                    style={{
                        backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
                        backgroundSize: '24px 24px'
                    }}
                />

                <VisualRenderer
                    layoutResult={engine.finalLayout}
                    renderState={renderState}
                    draggingNodeId={engine.interactionState.mode === 'DRAGGING_NODE' ? engine.interactionState.nodeId : null}
                    onNodePointerDown={(nodeId, pointer, offset) => {
                        // 1. Get Transform State
                        const rect = containerRef.current!.getBoundingClientRect();
                        const currentZoom = zoom.get();
                        const currentPanX = x.get();
                        const currentPanY = y.get();

                        // 2. Calculate Screen Relative
                        const screenX = pointer.x - rect.left;
                        const screenY = pointer.y - rect.top;

                        // 3. Transform to World (Match handleMove logic)
                        const worldX = (screenX - currentPanX) / currentZoom;
                        const worldY = (screenY - currentPanY) / currentZoom;

                        const mockEvent = {
                            clientX: pointer.x, // Engine uses this for delta calculation if needed
                            clientY: pointer.y,
                            stopPropagation: () => { },
                            preventDefault: () => { }
                        } as any;

                        engine.startDragNode(nodeId, mockEvent, { x: 0, y: 0 });
                        engine.handleMove(worldX, worldY, pointer.x, pointer.y, engine.finalLayout.anchors);
                    }}
                    onNodeDelete={useFlowStore((state) => state.deleteNode)}
                    onNodeRename={(id, title) => useFlowStore.getState().updateNode(id, { title })}
                    onNodeSettings={(id) => setSettingsNodeId(id)}
                />

                <InteractionLayer
                    anchors={engine.finalLayout.anchors}
                    interactionState={engine.interactionState}
                    previewState={engine.previewState}
                    onSlotClick={handleSlotClick}
                    activeSlotId={contextMenu?.slot.id}
                />

                {/* SELECTION BOX (Visual Overlay) */}
                <SelectionOverlay
                    isActive={engine.interactionState.mode === 'SELECTING'}
                    selectionBox={engine.interactionState.selectionBox}
                />

                {/* CONTEXT MENU (INSIDE ZOOMED CONTAINER) */}
                {contextMenu && (
                    <ContextNodeMenu
                        x={contextMenu.slot.x + 12}
                        y={contextMenu.slot.y - 12}
                        onSelect={(type) => {
                            useFlowStore.getState().insertNode(contextMenu.slot.id, type as any);
                            setContextMenu(null);
                        }}
                        onClose={() => setContextMenu(null)}
                    />
                )}
            </motion.div>

            {/* SETTINGS DRAWER */}
            <NodeSettingsDrawer
                open={!!settingsNodeId}
                nodeId={settingsNodeId}
                getNode={(id) => useFlowStore.getState().nodes[id]}
                onClose={() => setSettingsNodeId(null)}
                onSave={(id, patch) => useFlowStore.getState().updateNode(id, patch)}
            />

        </div>
    );
};
