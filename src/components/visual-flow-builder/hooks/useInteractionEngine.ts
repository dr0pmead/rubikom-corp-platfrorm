import { useState, useCallback, useRef, useMemo } from 'react';
import { useFlowStore } from '../store';
import { calculateLayout } from '../engine/LayoutEngine';
import { InteractionState, PreviewState, InteractionMode, AnchorMeta, InteractionIntent } from '../engine/InteractionEngine.types';
import { findClosestSlot, calculateIntent } from '../engine/InteractionEngine.core';
import { detachNode, applyIntent } from '../domain/FlowDomain';
import { buildGraph } from '../engine/GraphBuilder';
import { LayoutResult, FlowNode, LayoutAnchor } from '../engine/LayoutEngine.types';

export const useInteractionEngine = (
    currentLayout: LayoutResult
) => {

    // --- 1. STATE ---

    const [interaction, setInteraction] = useState<InteractionState>({
        mode: 'IDLE'
    });

    const interactionRef = useRef(interaction);
    interactionRef.current = interaction; // Keep ref synced for event handlers

    const [previewState, setPreviewState] = useState<PreviewState>({
        previewDSL: null,
        activeSlotId: null,
        isValidDrop: false
    });

    const [currentIntent, setCurrentIntent] = useState<InteractionIntent | null>(null);

    // --- FROZEN LAYOUT (UX STABILITY) ---
    const [frozenLayout, setFrozenLayout] = useState<LayoutResult | null>(null);

    // --- 2. REFS & STORE ---

    const { nodes, rootId, applyIntent: applyIntentToStore } = useFlowStore();

    // --- 3. ACTIONS ---

    const startDragNode = useCallback((nodeId: string, event: React.PointerEvent, offset?: { x: number, y: number }) => {
        event.stopPropagation();

        // CHECK IF MULTI-SELECTION
        const selectedIds = useFlowStore.getState().selectedNodeIds;
        const isMultiSelection = selectedIds.includes(nodeId) && selectedIds.length > 1;

        if (isMultiSelection) {
            // MULTI-DRAG MODE (Apple Style)
            // 0. CAPTURE POSITIONS (For "Fly-In" Animation)
            // We calculate offset relative to the Handle Node (which is under cursor)
            const handleNodePos = currentLayout.visualNodes.find(n => n.id === nodeId);
            const initialNodePositions: Record<string, { x: number; y: number }> = {};

            if (handleNodePos) {
                selectedIds.forEach(id => {
                    const pos = currentLayout.visualNodes.find(n => n.id === id);
                    if (pos) {
                        // Delta: Node Layout Pos - Handle Layout Pos
                        // If scale is 1, this is screen pixel delta.
                        // We ignore scale for now (assuming ~1), or it will just be a faster/slower fly-in.
                        initialNodePositions[id] = {
                            x: pos.x - handleNodePos.x,
                            y: pos.y - handleNodePos.y
                        };
                    }
                });
            }

            // 1. LIFT: Detach ALL selected nodes from the temporary graph
            let tempNodes = { ...nodes };
            let tempRootId = rootId;

            selectedIds.forEach(selectedId => {
                // Handle Root Lift
                if (tempRootId === selectedId) {
                    tempRootId = tempNodes[selectedId]?.next;
                }
                // Detach (Unlink from parents)
                tempNodes = detachNode(tempNodes, selectedId);
                // Remove (Exclude from layout)
                delete tempNodes[selectedId];
            });

            // 2. Re-Layout the "Background" (Gaps Close Up)
            const semanticGraph = buildGraph(tempNodes, tempRootId);
            const liftedLayout = calculateLayout(semanticGraph.entryNodeId, semanticGraph.nodes);
            setFrozenLayout(liftedLayout);

            // 3. Enter Interaction Mode
            setInteraction({
                mode: 'DRAGGING_SELECTION',
                draggedNodeId: nodeId, // The "Handle" node
                initialPointer: { x: event.clientX, y: event.clientY },
                dragOffset: offset || { x: 0, y: 0 },
                screenPointer: { x: event.clientX, y: event.clientY },
                currentPointer: { x: 0, y: 0 },
                selectedNodeIds: selectedIds,
                initialNodePositions // Store for DragProxy animation
            });

            // Layout is frozen, nodes disappear from canvas, Proxy takes over.
            return;
        }

        // 1. LIFT: Determine new Root if we are lifting the current Root
        let tempRootId = rootId;
        const node = nodes[nodeId];

        if (nodeId === rootId) {
            tempRootId = node?.next;
        }

        // 2. Detach & Remove
        // detachNode unlinks it from parents, but we also want to remove it from the "Frozen" map completely
        // so it doesn't render in the background.
        const liftedNodes = detachNode(nodes, nodeId);
        delete liftedNodes[nodeId]; // Actual removal

        // Transform to Semantic Graph (Inject Start/End)
        const semanticGraph = buildGraph(liftedNodes, tempRootId);
        const liftedLayout = calculateLayout(semanticGraph.entryNodeId, semanticGraph.nodes);

        setFrozenLayout(liftedLayout); // Freeze the "Lifted" state

        setInteraction({
            mode: 'DRAGGING_NODE',
            draggedNodeId: nodeId,
            initialPointer: { x: event.clientX, y: event.clientY },
            dragOffset: offset || { x: 0, y: 0 },
            screenPointer: { x: event.clientX, y: event.clientY },
            currentPointer: { x: 0, y: 0 }
        });

        // Set Preview to Lifted State immediately
        setPreviewState({
            previewDSL: liftedLayout,
            activeSlotId: null,
            isValidDrop: false
        });

    }, [nodes, rootId]);

    const startDragPalette = useCallback((nodeType: FlowNode['type'], event: React.PointerEvent) => {
        // Capture initial coordinates explicitly
        const initialX = event.clientX;
        const initialY = event.clientY;

        setFrozenLayout(currentLayout); // Freeze the CURRENT state

        setInteraction({
            mode: 'DRAGGING_PALETTE',
            draggedNodeType: nodeType,
            initialPointer: { x: initialX, y: initialY },
            // Explicit offset to center the card (w=260 -> 130, h~80 -> 40)
            dragOffset: { x: 130, y: 40 },
            screenPointer: { x: initialX, y: initialY },
            currentPointer: { x: initialX, y: initialY }
        });
    }, [currentLayout]);

    // START BOX SELECTION
    const startSelection = useCallback((worldPointer: { x: number, y: number }) => {
        setInteraction({
            mode: 'SELECTING',
            selectionBox: {
                startX: worldPointer.x,
                startY: worldPointer.y,
                currentX: worldPointer.x,
                currentY: worldPointer.y
            },
            selectedNodeIds: []
        });
    }, []);

    const handleMove = useCallback((localX: number, localY: number, screenX: number, screenY: number, anchors: LayoutAnchor[]) => {
        const state = interactionRef.current;
        if (state.mode === 'IDLE') return;

        setInteraction(prev => ({
            ...prev,
            currentPointer: { x: localX, y: localY },
            screenPointer: { x: screenX, y: screenY }
        }));

        // A. Hit Test (Use LOCAL coords)
        // CRITICAL CHANGE: Use anchors from PREVIEW state if available (the lifted layout), 
        // A. Hit Test (Use LOCAL coords)
        // CRITICAL CHANGE: Use anchors from PREVIEW state if available (the lifted layout), 
        // otherwise current. We want to hit test against the "stable" background.

        if (state.mode === 'SELECTING' && state.selectionBox) {
            setInteraction(prev => ({
                ...prev,
                selectionBox: {
                    ...prev.selectionBox!,
                    currentX: localX,
                    currentY: localY
                }
            }));
            // Selection logic computed in FlowCanvas or here? Better here if we have layout.
            // But layout is in props.
            return;
        }

        let targetAnchors = anchors;
        if ((state.mode === 'DRAGGING_NODE' || state.mode === 'DRAGGING_SELECTION') && previewState.previewDSL) {
            targetAnchors = previewState.previewDSL.anchors;
        } else if (state.mode === 'DRAGGING_SELECTION') {
            // If dragging selection, we haven't lifted/previewed anything (we use current layout)
            targetAnchors = anchors;
        }

        const closestSlot = findClosestSlot(localX, localY, targetAnchors);

        if (closestSlot) {
            // B. Calculate Intent 
            const intent = calculateIntent(state, closestSlot);

            if (intent) {
                // C. VISUAL FEEDBACK ONLY
                setPreviewState(prev => ({
                    ...prev,
                    activeSlotId: closestSlot.id,
                    isValidDrop: true
                }));
                setCurrentIntent(intent);
            } else {
                setPreviewState(prev => ({ ...prev, activeSlotId: null, isValidDrop: false }));
                setCurrentIntent(null);
            }
        } else {
            setPreviewState(prev => ({ ...prev, activeSlotId: null, isValidDrop: false }));
            setCurrentIntent(null);
        }

    }, [nodes, rootId, previewState.previewDSL]);

    // --- GLOBAL EVENT LISTENERS ---

    const cancel = useCallback(() => {
        setInteraction({ mode: 'IDLE' });
        setFrozenLayout(null); // UNFREEZE
        setPreviewState({ previewDSL: null, activeSlotId: null, isValidDrop: false });
        setCurrentIntent(null);
    }, []);

    const commit = useCallback(() => {
        // Prevent committing if not dragging
        if (interactionRef.current.mode === 'IDLE') return;

        // COMMIT SELECTION
        if (interactionRef.current.mode === 'SELECTING') {
            const { selectionBox } = interactionRef.current;
            if (selectionBox) {
                // Determine selected nodes
                const x1 = Math.min(selectionBox.startX, selectionBox.currentX);
                const x2 = Math.max(selectionBox.startX, selectionBox.currentX);
                const y1 = Math.min(selectionBox.startY, selectionBox.currentY);
                const y2 = Math.max(selectionBox.startY, selectionBox.currentY);

                const selectedIds = currentLayout.visualNodes
                    .filter(node => {
                        const nx1 = node.x;
                        const ny1 = node.y;
                        const nx2 = node.x + node.width;
                        const ny2 = node.y + node.height;

                        return (x1 < nx2 && x2 > nx1 && y1 < ny2 && y2 > ny1);
                    })
                    .map(n => n.id);

                useFlowStore.getState().selectNodes(selectedIds);
            }
            cancel();
            return;
        }

        // COMMIT SELECTION DRAG (Multi-Node Move)
        if (interactionRef.current.mode === 'DRAGGING_SELECTION') {
            console.log('📦 COMMIT SELECTION: Checking...', { activeSlot: previewState.activeSlotId, selected: interactionRef.current.selectedNodeIds, intentTarget: currentIntent?.target });

            if (previewState.activeSlotId && currentIntent?.target) {
                console.log('🚀 MOVING SELECTION TO:', currentIntent.target);
                useFlowStore.getState().moveNodes(interactionRef.current.selectedNodeIds || [], currentIntent.target);
                useFlowStore.getState().clearSelection();
            } else {
                console.warn('⚠️ COMMIT SELECTION FAILED: No Active Slot or Intent target missing');
            }
            cancel();
            return;
        }

        if (currentIntent) {
            console.log('✅ COMMIT DISPATCHED:', currentIntent);

            // CRITICAL FIX: ID Collision Prevention
            const finalIntent = { ...currentIntent };

            if (finalIntent.type === 'INSERT' && (finalIntent.tempId?.startsWith('preview-') || finalIntent.tempId === 'preview-insert-node')) {
                // Strip the tempId so FlowDomain generates a fresh UUID
                finalIntent.tempId = undefined;
            }

            // "The Moment of Truth": We send the exact same intent to the store
            applyIntentToStore(finalIntent);
        } else {
            // Only warn if NOT selecting (since commit is called on mouseup for selection too)
            if (interactionRef.current.mode !== 'SELECTING') {
                console.warn('❌ COMMIT CALLED BUT NO INTENT');
            }
        }
        cancel();
    }, [currentIntent, applyIntentToStore, cancel, currentLayout, previewState]);


    // --- 4. OUTPUT ---

    // STRICT UX RULE: While dragging, the Graph is FROZEN.
    const finalLayout = useMemo(() => {
        if (interaction.mode === 'DRAGGING_NODE' || interaction.mode === 'DRAGGING_PALETTE' || interaction.mode === 'DRAGGING_SELECTION') {
            return frozenLayout || currentLayout;
        }
        return currentLayout;
    }, [currentLayout, frozenLayout, interaction.mode]);

    return {
        // State
        interactionState: interaction,
        previewState,
        finalLayout,
        currentIntent,

        // Actions
        startDragNode,
        startDragPalette,
        startSelection,
        handleMove,
        handleMove,
        commit,
        cancel
    };
};
