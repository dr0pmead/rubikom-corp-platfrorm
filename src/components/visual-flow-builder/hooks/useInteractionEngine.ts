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
        // otherwise current. We want to hit test against the "stable" background.

        let targetAnchors = anchors;
        if (state.mode === 'DRAGGING_NODE' && previewState.previewDSL) {
            targetAnchors = previewState.previewDSL.anchors;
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
            console.warn('❌ COMMIT CALLED BUT NO INTENT');
        }
        cancel();
    }, [currentIntent, applyIntentToStore, cancel]);


    // --- 4. OUTPUT ---

    // STRICT UX RULE: While dragging, the Graph is FROZEN.
    const finalLayout = useMemo(() => {
        if (interaction.mode === 'DRAGGING_NODE' || interaction.mode === 'DRAGGING_PALETTE') {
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
        handleMove,
        commit,
        cancel
    };
};
