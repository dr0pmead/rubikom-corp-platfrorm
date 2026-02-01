
import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutResult, VisualNode, LayoutRoute, LayoutBus, LayoutAnchor } from '../engine/LayoutEngine.types';
import { RenderState, RenderNodeState } from '../engine/RenderState.types';
import { NodeCard } from './NodeCard'; // We use NodeCard directly, bypassing recursive LogicNode/LoopNode
import { FlowNode } from '../types';
import { cn } from '@/lib/utils';
import { useFlowStore } from '../store';
import { useNodeCatalog } from '../store/catalog';

// --- TYPES ---

interface VisualRendererProps {
    layoutResult: LayoutResult;
    onNodePointerDown: (nodeId: string, pointer: { x: number, y: number }, offset: { x: number, y: number }) => void;
    onNodeDelete?: (id: string) => void;
    onNodeRename?: (id: string, newTitle: string) => void;
    onNodeSettings?: (id: string) => void;
}

// --- SUBCOMPONENTS ---

// --- STABLE ANIMATION CONFIG ---
// Commercial-Grade: Fast, rigid, mechanical feel. No "Jelly".
const SYNC_TRANSITION = {
    type: "spring",
    damping: 30,
    stiffness: 350,
    mass: 1
};

// Memoized hook for selection performance
const useIsSelected = (id: string) => useFlowStore(state => state.selectedNodeIds.includes(id));

const RouteLayer = memo(({ paths, buses }: { paths: RenderPathState[], buses: LayoutBus[] }) => {
    return (
        <svg
            className="absolute top-0 left-0 overflow-visible pointer-events-none"
            style={{ width: 1, height: 1 }}
        >
            <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                    <polygon points="0 0, 10 3.5, 0 7" fill="#9ca3af" />
                </marker>
            </defs>

            {/* 1. BUSES (REMOVED - Superseded by Continuous Flow Paths) */}
            {/* 
               Legacy buses were straight lines. New Flow Paths cover the geometry 
               with strict continuity and rounded corners. 
               Rendering buses causes "webbing" artifacts under the curves.
            */}

            {/* 2. FLOW PATHS (Continuous Lines) */}
            <AnimatePresence>
                {paths.map(path => (
                    <motion.path
                        key={path.id}
                        // CONTINUOUS DEFORMATION
                        initial={{ opacity: 0, d: path.d, pathLength: 0 }}
                        animate={{
                            opacity: path.opacity,
                            d: path.d,
                            pathLength: path.pathLength !== undefined ? path.pathLength : 1
                        }}
                        // EXIT ANIMATION
                        exit={{ opacity: 0, transition: { duration: 0.2 } }}

                        transition={{
                            d: { type: "spring", stiffness: 300, damping: 30 }, // Morph shape
                            opacity: { duration: 0.2 }, // Fade in new chains
                            pathLength: { duration: 0.4, ease: "easeOut" } // Grow new
                        }}
                        d={path.d}
                        fill="none"
                        stroke="var(--flow-line-color)"
                        strokeWidth="2"
                        // className="dark:stroke-zinc-600" // REMOVED: Using theme variable instead
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    />
                ))}
            </AnimatePresence>
        </svg>
    );
});

const VisualNodeComponent = memo((props: {
    nodeState: RenderNodeState;
    onNodePointerDown: (id: string, pointer: { x: number, y: number }, offset: { x: number, y: number }) => void;
    onDelete?: (id: string) => void;
    onInlineRename?: (id: string, newTitle: string) => void;
    onOpenSettings?: (id: string) => void;
}) => {
    const { nodeState, onNodePointerDown, onOpenSettings } = props;
    const isSelected = useIsSelected(nodeState.id); // Valid hook usage since VisualNodeComponent is a component
    const definition = useNodeCatalog(s => s.definitions[nodeState.type] || undefined);

    const flowNode: FlowNode = {
        id: nodeState.id,
        type: nodeState.type as any,
        data: nodeState.data || {}
    };

    // Special Case: Branch Delete Button
    if (nodeState.type === 'branch-delete') {
        return (
            <motion.div
                className="absolute flex items-center justify-center pointer-events-auto bg-[var(--color-surface)] border border-[var(--flow-line-color)] rounded-full shadow-sm z-30 cursor-pointer hover:bg-[var(--surface-hover)] transition-colors group"
                style={{
                    left: nodeState.next.x,
                    top: nodeState.next.y,
                    width: nodeState.width,
                    height: nodeState.height,
                }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0 }}
                onClick={(e) => {
                    e.stopPropagation();
                    const { parentNodeId, branchId } = nodeState.data;
                    if (parentNodeId && branchId) {
                        useFlowStore.getState().removeBranch(parentNodeId, branchId);
                    }
                }}
            >
                {/* Minus Icon */}
                <svg width="8" height="2" viewBox="0 0 8 2" fill="currentColor" className="text-[var(--flow-node-text-secondary)] group-hover:text-red-500">
                    <rect width="8" height="2" rx="1" />
                </svg>
            </motion.div>
        );
    }



    // Special Case: Condition Values (Internal Logic) OR No Animation flag
    if (nodeState.type === 'condition-value' || !nodeState.animate) {
        return (
            <motion.div
                // CRITICAL LAYOUT FIX: No LayoutId. Strict absolute positioning.
                className={cn(
                    "absolute flex items-center justify-center px-2 py-1 bg-[var(--color-surface)] border border-[var(--flow-line-color)] rounded-md shadow-sm text-xs font-semibold z-20",
                    "text-[var(--flow-node-text-secondary)] pointer-events-auto cursor-pointer hover:border-blue-500",
                    "hover:scale-105 active:scale-95 transition-transform" // Add click feedback
                )}
                onClick={(e) => {
                    e.stopPropagation();
                    if (nodeState.data?.parentNodeId && nodeState.data?.branchId) {
                        // Pass Composite ID to define we are editing a SPECIFIC BRANCH
                        onOpenSettings && onOpenSettings(`${nodeState.data.parentNodeId}::branch::${nodeState.data.branchId}`);
                    }
                }}
                style={{
                    left: nodeState.next.x,
                    top: nodeState.next.y,
                    width: nodeState.width,
                    height: nodeState.height,
                    marginLeft: 0,
                    marginTop: 0
                }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{
                    opacity: 0,
                    scale: 0.8,
                    transition: { duration: 0.2 }
                }}
                transition={{ duration: 0.2 }}
            >
                {nodeState.data?.label || 'Value'}
            </motion.div >
        );
    }

    const isStartEnd = nodeState.type === 'start' || nodeState.type === 'end';

    // Delayed Drag Logic
    const handlePointerDown = (e: React.PointerEvent) => {
        if (isStartEnd) return;
        if (!(e.target as HTMLElement).closest('.drag-handle')) return;

        e.stopPropagation();
        e.preventDefault();

        const nodeId = nodeState.id;

        // SELECTION LOGIC
        const store = useFlowStore.getState();
        // If Shift/Ctrl -> Add to selection
        if (e.shiftKey || e.ctrlKey || e.metaKey) {
            store.addToSelection([nodeId]);
        } else {
            // If already selected, do not Deselect others yet (might be drag-multi)
            // If NOT selected, Select Single
            if (!store.selectedNodeIds.includes(nodeId)) {
                store.selectNodes([nodeId]);
            }
        }

        // PRECISE DRAG OFFSET (Visual Stickiness)
        // Get the visual element's rect to calculate where we grabbed it relative to Top-Left
        const currentTarget = e.currentTarget as HTMLElement;
        const rect = currentTarget.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        // IMMEDIATE DRAG START (Apple Style - No Delay)
        onNodePointerDown(nodeId, { x: e.clientX, y: e.clientY }, { x: offsetX, y: offsetY });
        useFlowStore.getState().setIsDragging(true);

        const cancel = () => {
            useFlowStore.getState().setIsDragging(false);
        };
        window.addEventListener('pointerup', cancel, { once: true });
        window.addEventListener('pointercancel', cancel, { once: true });
    };

    // MANUAL ANIMATION INTERPOLATION (Robust against Zoom)
    return (
        <motion.div
            // NO layoutId
            className="absolute z-20 flow-node-wrapper pointer-events-auto"

            // Initial State: From Prev
            initial={{
                x: nodeState.prev.x,
                y: nodeState.prev.y,
                opacity: nodeState.phase === 'entering' ? 0 : 1,
                scale: nodeState.phase === 'entering' ? 0.8 : 1
            }}

            // Target State: To Next
            animate={{
                x: nodeState.next.x,
                y: nodeState.next.y,
                opacity: 1,
                scale: 1
            }}

            // EXIT ANIMATION (Symmetric Physics)
            exit={{
                opacity: 0,
                scale: 0.8,
                transition: { type: "spring", stiffness: 500, damping: 30 }
            }}

            style={{
                width: nodeState.width,
                height: nodeState.height,
                // left/top are 0 because we strictly use transform (x/y)
                left: 0,
                top: 0
            }}

            transition={{
                type: "spring", stiffness: 500, damping: 30
            }}
        >
            <div
                className="w-full h-full flex justify-center pointer-events-auto flow-node-entity"
                onPointerDown={handlePointerDown}
            >
                <NodeCard
                    node={flowNode}
                    canDrag={!isStartEnd}
                    onDelete={props.onDelete}
                    onInlineRename={props.onInlineRename}
                    onInlineRename={props.onInlineRename}
                    onOpenSettings={props.onOpenSettings}
                    selected={isSelected} // Pass down selection
                    definition={definition}
                />
            </div>
        </motion.div>
    );
});

// --- MAIN EXPORT ---

export const VisualRenderer = ({
    layoutResult,
    renderState,
    onNodePointerDown,
    draggingNodeId,
    onNodeDelete,
    onNodeRename,
    onNodeSettings
}: VisualRendererProps & { renderState: RenderState, draggingNodeId?: string | null }) => {

    const nodes = React.useMemo(() => Array.from(renderState.nodes.values()), [renderState]);
    const paths = React.useMemo(() => Array.from(renderState.paths.values()), [renderState]);

    return (
        <div className="absolute top-0 left-0 w-0 h-0 overflow-visible pointer-events-none">
            {/* 1. Routes (Bottom Layer) - Now using Render Paths */}
            <RouteLayer paths={paths} buses={layoutResult.buses} />

            {/* 2. Nodes (Top Layer) */}
            <AnimatePresence>
                {nodes.map(nodeState => (
                    <VisualNodeComponent
                        key={nodeState.layoutId}
                        nodeState={nodeState}
                        onNodePointerDown={onNodePointerDown}
                        onDelete={onNodeDelete}
                        onInlineRename={onNodeRename}
                        onOpenSettings={onNodeSettings}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
};
