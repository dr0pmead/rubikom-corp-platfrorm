import React, { memo } from 'react';
import { VisualNode } from '../../engine/LayoutEngine.types';
import { NodeShell } from './NodeShell';
import { NodeContent } from './NodeContent';

interface UniversalNodeLayerProps {
    nodes: VisualNode[];
    onNodePointerDown?: (id: string, e: React.PointerEvent) => void;
    selection?: string[]; // IDs of selected nodes
}

export const UniversalNodeLayer = memo(({ nodes, onNodePointerDown, selection = [] }: UniversalNodeLayerProps) => {
    return (
        <div className="absolute inset-0 pointer-events-none z-10 block">
            {nodes.map(node => (
                <div
                    key={node.layoutId}
                    className="absolute pointer-events-auto"
                // Position is mostly handled by NodeShell's animation, 
                // but we need a stable container for hydration if needed.
                // Actually, NodeShell handles absolute positioning via framer-motion.
                // So we just render NodeShell.
                >
                    <NodeShell
                        x={node.x}
                        y={node.y}
                        width={node.width}
                        height={node.height}
                        layoutId={node.layoutId}
                        isSelected={selection.includes(node.id)}
                        // Logic for dragging is handled by canvas context usually, 
                        // but visual state is passed here if we had it.
                        // For now we assume idle.
                        onPointerDown={(e) => onNodePointerDown?.(node.id, e)}
                    >
                        <NodeContent node={node} />
                    </NodeShell>
                </div>
            ))}
        </div>
    );
});

UniversalNodeLayer.displayName = 'UniversalNodeLayer';
