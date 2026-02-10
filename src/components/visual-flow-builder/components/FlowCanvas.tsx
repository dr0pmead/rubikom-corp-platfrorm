'use client';

import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useVelocity, useDragControls, animate, useTransform } from 'framer-motion';
import { VisualRenderer } from './VisualRenderer';
import { InteractionLayer } from './InteractionLayer';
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

    // 1. MOTION VALUES & CONTROLS
    const dragControls = useDragControls();
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const zoom = useMotionValue(1);

    // Anchors Ref (Stabilized for events)
    const anchorsRef = useRef(engine.finalLayout.anchors);
    useEffect(() => { anchorsRef.current = engine.finalLayout.anchors; }, [engine.finalLayout.anchors]);

    // 2. STATE
    const [contextMenu, setContextMenu] = useState<{ slot: any } | null>(null);
    const [isReady, setIsReady] = useState(false);

    const handleSlotClick = (e: React.MouseEvent, slot: any) => {
        setContextMenu({ slot });
    };

    const isDraggingRef = useRef(false);

    // Close on any interaction (Click, Pan, Zoom)
    useEffect(() => {
        if (!contextMenu) return;

        const closeMenu = () => {
            if (isDraggingRef.current) return;
            setContextMenu(null);
        };

        window.addEventListener('click', closeMenu);
        return () => window.removeEventListener('click', closeMenu);
    }, [contextMenu]);

    // Keyboard Shortcuts
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const activeEl = document.activeElement as HTMLElement | null;
            const isInput = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA' || activeEl?.isContentEditable;
            if (isInput) return;

            if (e.key === 'Delete' || e.key === 'Backspace') {
                const selectedIds = useFlowStore.getState().selectedNodeIds;
                if (selectedIds.length > 0) {
                    selectedIds.forEach(id => useFlowStore.getState().deleteNode(id));
                    useFlowStore.getState().clearSelection();
                }
            }

            if (e.key === 'Escape') {
                useFlowStore.getState().clearSelection();
                setSettingsNodeId(null);
                setContextMenu(null);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    // --- COORDINATE SYSTEM HELPERS ---
    const screenToWorld = (clientX: number, clientY: number) => {
        if (!containerRef.current) return { x: 0, y: 0 };
        const rect = containerRef.current.getBoundingClientRect();
        const screenX = clientX - rect.left;
        const screenY = clientY - rect.top;

        const z = zoom.get();
        const panX = x.get();
        const panY = y.get();

        return {
            x: (screenX - panX) / z,
            y: (screenY - panY) / z,
        };
    };

    // Updated Constraints Logic (Layout Based)
    const updateConstraints = () => {
        if (engine.interactionState.mode !== 'IDLE') return;
        if (!containerRef.current) return;

        const viewport = containerRef.current.getBoundingClientRect();
        const z = zoom.get();

        const vNodes = engine.finalLayout?.visualNodes ?? [];
        if (!vNodes.length) {
            setConstraints({ left: -2000, right: 2000, top: -2000, bottom: 2000 });
            return;
        }

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        for (const n of vNodes) {
            minX = Math.min(minX, n.x);
            minY = Math.min(minY, n.y);
            maxX = Math.max(maxX, n.x + n.width);
            maxY = Math.max(maxY, n.y + n.height);
        }

        const margin = 600; // Screen pixels margin

        // transform: screen = pan + world * z
        // Left bound: content right edge shouldn't go too far left
        const left = viewport.width - (maxX * z) - margin;
        const right = margin - (minX * z);
        const top = viewport.height - (maxY * z) - margin;
        const bottom = margin - (minY * z);

        setConstraints({ left, right, top, bottom });
    };

    // Update constraints when Layout or Zoom changes
    useEffect(() => {
        updateConstraints();
    }, [engine.finalLayout, zoom]);

    // Re-bind zoom listener to trigger updates
    useEffect(() => {
        const unsubscribe = zoom.on('change', () => {
            // Optional: Debounce this if needed, but doing it live keeps constraints strict
            // For now, let's rely on the useEffect dependency above which might not catch MotionValue changes directly?
            // Actually useEffect [zoom] only fires if `zoom` object reference changes (it doesn't).
            // So we need to listen explicitly.
            updateConstraints();
        });
        return unsubscribe;
    }, []);

    // --- ZOOM LOGIC (FIGMA STYLE) ---
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const onWheel = (e: WheelEvent) => {
            e.preventDefault();

            const ZOOM_SENSITIVITY = 0.002;
            const MIN_ZOOM = 0.5;
            const MAX_ZOOM = 1.1;

            const currentZoom = zoom.get();
            const delta = -e.deltaY * ZOOM_SENSITIVITY;
            const nextZoom = clamp(currentZoom + delta, MIN_ZOOM, MAX_ZOOM);

            if (nextZoom === currentZoom) return;

            const rect = container.getBoundingClientRect();
            const isZoomIn = delta > 0;

            const pivotX = isZoomIn ? e.clientX - rect.left : rect.width / 2;
            const pivotY = isZoomIn ? e.clientY - rect.top : rect.height / 2;

            const currentX = x.get();
            const currentY = y.get();

            // worldX = (pivotX - panX) / scale
            const worldX = (pivotX - currentX) / currentZoom;
            const worldY = (pivotY - currentY) / currentZoom;

            // nextPanX = pivotX - (worldX * nextScale)
            const nextPanX = pivotX - (worldX * nextZoom);
            const nextPanY = pivotY - (worldY * nextZoom);

            const transition = { type: 'spring' as const, stiffness: 200, damping: 25 };

            animate(x, nextPanX, transition);
            animate(y, nextPanY, transition);
            animate(zoom, nextZoom, transition);
        };

        container.addEventListener('wheel', onWheel, { passive: false });
        return () => container.removeEventListener('wheel', onWheel);
    }, []);


    // 1. INIT EFFECT (Auto-Center)
    useEffect(() => {
        if (containerRef.current) {
            const viewport = containerRef.current.getBoundingClientRect();
            x.set(viewport.width / 2);
            y.set(viewport.height / 2);
        }
        requestAnimationFrame(() => setIsReady(true));
    }, []);


    // --- GLOBAL POINTER HANDLING ---
    useEffect(() => {
        if (engine.interactionState.mode === 'IDLE') return;

        const onPointerMove = (e: PointerEvent) => {
            if (!containerRef.current) return;
            // Use unified helper
            const p = screenToWorld(e.clientX, e.clientY);
            engine.handleMove(p.x, p.y, e.clientX, e.clientY, anchorsRef.current);
        };

        const onPointerUp = (e: PointerEvent) => {
            engine.commit();
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);

        return () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerUp);
        };
    }, [engine.interactionState.mode, engine.handleMove, engine.commit]); // Zoom/Pan are accessed via get(), no dependency needed

    // --- SYNC INTERACTION STATE TO STORE ---
    useEffect(() => {
        const isDragging = engine.interactionState.mode !== 'IDLE';
        useFlowStore.getState().setIsDragging(isDragging);
    }, [engine.interactionState.mode]);

    // --- RENDER STATE MANAGER INTEGRATION ---
    const [renderState, setRenderState] = useState<import('../engine/RenderState.types').RenderState>({
        nodes: new Map(), edges: new Map(), paths: new Map()
    });
    const prevRenderStateRef = useRef<import('../engine/RenderState.types').RenderState | null>(null);

    useEffect(() => {
        const rs = RenderStateManager.compute(
            prevRenderStateRef.current,
            engine.finalLayout,
            { type: 'move' }
        );
        prevRenderStateRef.current = rs;
        setRenderState(rs);
    }, [engine.finalLayout]);

    // --- MENU MOTION VALUES ---
    // If contextMenu is open, we create transforms to track its position
    // We conditionally call useTransform? No, hooks must be unconditional.
    // So we use a subcomponent or a stable transform.
    // Let's use a stable transform that computes based on x/y/zoom and "current slot".
    // But "current slot" is not a motion value.
    // We can use a MotionValue for slotPos?

    return (
        <div
            ref={containerRef}
            className={cn(
                "w-full h-full bg-[#f5f5f5] dark:bg-background relative overflow-hidden touch-none select-none", // overflow-hidden enforce
                engine.interactionState.mode === 'IDLE' ? "cursor-default pointer-events-auto" : "cursor-grabbing"
            )}
            onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('.flow-node-entity')) return;

                const isSelection = e.ctrlKey || e.metaKey;
                if (isSelection) {
                    const p = screenToWorld(e.clientX, e.clientY);
                    engine.startSelection(p);
                }

                const isPan = !isSelection;
                if (isPan) {
                    dragControls.start(e);
                    if (e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
                        useFlowStore.getState().clearSelection();
                    }
                }
            }}
        >
            <motion.div
                ref={contentRef}
                drag
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={constraints}
                dragElastic={0.2}
                dragMomentum={true}
                onDragStart={() => { isDraggingRef.current = true; }}
                onDragEnd={() => { setTimeout(() => { isDraggingRef.current = false; }, 50); }}
                style={{ x, y, scale: zoom, opacity: isReady ? 1 : 0, transformOrigin: '0 0' }}
                className="absolute inset-0 overflow-visible will-change-transform z-10"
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
                        // Use unified logic
                        // pointer is {x,y} in client coordinates? No, VisualRenderer usually gives local? 
                        // VisualRenderer passes `pointer` which is usually from the event.
                        // Let's assume we get the event or client values.
                        // Actually existing code: `const mockEvent ...`.
                        // We will just use the event data if passed, or rebuild it.
                        // The `VisualRenderer` signature in existing code: (nodeId, pointer, offset)
                        // pointer has .x .y.

                        const p = screenToWorld(pointer.x, pointer.y);

                        const mockEvent = {
                            clientX: pointer.x,
                            clientY: pointer.y,
                            stopPropagation: () => { },
                            preventDefault: () => { }
                        } as any;

                        engine.startDragNode(nodeId, mockEvent, { x: 0, y: 0 }); // Offset calc logic inside engine?
                        engine.handleMove(p.x, p.y, pointer.x, pointer.y, anchorsRef.current);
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

                <SelectionOverlay
                    isActive={engine.interactionState.mode === 'SELECTING'}
                    selectionBox={engine.interactionState.selectionBox}
                />

            </motion.div>

            {/* SCREEN OVERLAY (Menu, Tooltips) */}
            <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
                {contextMenu && (
                    <MenuOverlay
                        slot={contextMenu.slot}
                        x={x} y={y} zoom={zoom}
                        onClose={() => setContextMenu(null)}
                    />
                )}
            </div>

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

// Helper Component for Menu Positioning
const MenuOverlay = ({ slot, x, y, zoom, onClose }: any) => {
    // x, y, zoom are MotionValues. slot is static.
    const menuX = useTransform([x, zoom], ([px, z]) => {
        const val = (Number(px) || 0) + (Number(slot?.x) || 0) * (Number(z) || 1);
        return Number.isFinite(val) ? val : 0;
    });

    const menuY = useTransform([y, zoom], ([py, z]) => {
        const val = (Number(py) || 0) + (Number(slot?.y) || 0) * (Number(z) || 1);
        return Number.isFinite(val) ? val : 0;
    });

    if (!slot) return null;

    return (
        <motion.div
            style={{ left: menuX, top: menuY }}
            className="absolute pointer-events-auto"
        >
            <ContextNodeMenu
                x={12} // Local offset
                y={-12}
                onSelect={(type) => {
                    useFlowStore.getState().insertNode(slot.id, type as any);
                    onClose();
                }}
                onClose={onClose}
            />
        </motion.div>
    );
};
