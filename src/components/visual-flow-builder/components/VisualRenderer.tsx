
import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutResult, VisualNode, LayoutRoute, LayoutBus, LayoutAnchor } from '../engine/LayoutEngine.types';
import { RenderState, RenderNodeState } from '../engine/RenderState.types';
import { NodeCard } from './NodeCard'; // We use NodeCard directly, bypassing recursive LogicNode/LoopNode
import { FlowNode } from '../types';
import { cn } from '@/lib/utils';
import { useFlowStore } from '../store';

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

            {/* 1. BUSES (Remain separate entities) */}
            {buses.map(bus => (
                <motion.line
                    key={bus.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    x1={bus.xStart} y1={bus.y} x2={bus.xEnd} y2={bus.y}
                    stroke="#9ca3af"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="dark:stroke-zinc-600"
                />
            ))}

            {/* 2. FLOW PATHS (Continuous Lines) */}
            {paths.map(path => (
                <motion.path
                    key={path.id}
                    // CONTINUOUS DEFORMATION
                    // The path ID is stable (based on chain start). 
                    // When nodes are added, points change, 'd' animates.
                    initial={{ opacity: 0, d: path.d }}
                    animate={{ opacity: 1, d: path.d }}
                    transition={{
                        d: { type: "spring", stiffness: 300, damping: 30 }, // Morph shape
                        opacity: { duration: 0.2 } // Fade in new chains
                    }}
                    d={path.d}
                    fill="none"
                    stroke="#9ca3af"
                    strokeWidth="2"
                    className="dark:stroke-zinc-600"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            ))}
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
    const { nodeState, onNodePointerDown } = props;

    const flowNode: FlowNode = {
        id: nodeState.id,
        type: nodeState.type as any,
        data: nodeState.data || {}
    };

    // Special Case: Condition Values (Internal Logic) OR No Animation flag
    if (nodeState.type === 'condition-value' || !nodeState.animate) {
        return (
            <motion.div
                // CRITICAL LAYOUT FIX: No LayoutId. Strict absolute positioning.
                className={cn(
                    "absolute flex items-center justify-center px-2 py-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md shadow-sm text-xs font-semibold z-20",
                    "text-zinc-600 dark:text-zinc-300 pointer-events-auto cursor-pointer hover:border-blue-500"
                )}
                style={{
                    left: nodeState.next.x,
                    top: nodeState.next.y,
                    width: nodeState.width,
                    height: nodeState.height,
                    marginLeft: 0,
                    marginTop: 0
                }}
                // Fade only
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
            >
                {nodeState.data?.label || 'Value'}
            </motion.div>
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
        const startX = e.clientX;
        const startY = e.clientY;

        const timeoutId = setTimeout(() => {
            onNodePointerDown(nodeId, { x: startX, y: startY }, { x: 0, y: 0 });
        }, 150);

        const cancel = () => clearTimeout(timeoutId);
        window.addEventListener('pointerup', cancel, { once: true });
        window.addEventListener('pointercancel', cancel, { once: true });
    };

    // MANUAL ANIMATION INTERPOLATION (Robust against Zoom)
    return (
        <motion.div
            // NO layoutId
            className="absolute z-20 flow-node-wrapper"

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
                    onOpenSettings={props.onOpenSettings}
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
