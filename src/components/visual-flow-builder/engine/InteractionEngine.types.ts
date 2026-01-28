
import { FlowNode } from './LayoutEngine.types';

// --- ANCHOR METADATA ---
// Strict typing for anchor metadata as per 'interaction-engine-architect' skill.
// This replaces any string parsing of IDs.

export type InteractionContainerType = 'main' | 'branch' | 'loop-body' | 'loop-exit';

export interface AnchorMeta {
    parentNodeId?: string;       // ID of the container owner (e.g., Condition Node ID)
    containerType: InteractionContainerType;
    index: number;               // Insertion index within the container
    branchId?: string;           // If inside a branch (Condition)
    isInteractive?: boolean;     // Should this anchor be a valid drop target?
}

// --- STATE MACHINE ---

export type InteractionMode =
    | 'IDLE'
    | 'DRAGGING_PALETTE'   // Dragging a new node type from the palette
    | 'DRAGGING_NODE'      // Dragging an existing node (Live Reorder)
    | 'MENU_OPEN'          // Context menu or Insert menu open
    | 'COMMITTING'         // Async operation in progress
    | 'DRAGGING_SELECTION' // Dragging a selection box
    | 'SELECTING';         // Box Selection

export interface InteractionState {
    mode: InteractionMode;

    // Drag Context
    draggedNodeId?: string;             // For DRAGGING_NODE
    draggedNodeType?: FlowNode['type']; // For DRAGGING_PALETTE

    dragStartPointer?: { x: number; y: number };
    dragStartPointer?: { x: number; y: number };
    currentPointer?: { x: number; y: number }; // Local logic coordinates
    screenPointer?: { x: number; y: number };  // Screen visual coordinates
    dragOffset?: { x: number; y: number };     // Offset from mouse to node top-left (screen)

    // Selection Context
    selectionBox?: {
        startX: number;
        startY: number;
        currentX: number;
        currentY: number;
    };
    selectedNodeIds?: string[]; // Temp selection during drag
    initialNodePositions?: Record<string, { x: number; y: number }>; // For "Fly-In" animation
}

// --- PREVIEW STATE ---

export interface PreviewState {
    // The "Virtual" DSL. 
    // If null, render the Real DSL from Store.
    // If set, render this DSL (it contains the moved/inserted node).
    previewDSL: Record<string, FlowNode> | null;

    // Visual Feedback
    activeSlotId: string | null;  // The slot currently hovered/snapped to
    isValidDrop: boolean;         // Is the current position valid?
}

// --- INTENTS ---
// Actions that the Interaction Engine requests the Store to perform.

export type InteractionIntent =
    | { type: 'INSERT'; nodeType: FlowNode['type']; target: AnchorMeta; tempId?: string }
    | { type: 'MOVE'; nodeId: string; target: AnchorMeta }
    | { type: 'DELETE'; nodeId: string }
    | { type: 'ADD_CONDITION_VALUE'; conditionNodeId: string }
    | { type: 'EDIT_CONDITION_VALUE'; conditionNodeId: string; valueId: string; label: string }
    | { type: 'REMOVE_CONDITION_VALUE'; conditionNodeId: string; valueId: string };
