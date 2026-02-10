import React, { memo } from 'react';
import { VisualNode } from '../../engine/LayoutEngine.types';
import { NodeCard } from '../NodeCard';
import { useNodeCatalog } from '../../store/catalog';

export const NodeLayer = ({ nodes }: { nodes: VisualNode[] }) => {
    const definitions = useNodeCatalog(s => s.definitions);

    return (
        <div className="absolute inset-0 pointer-events-none z-10 block">
            {/* The layer itself is pointer-events-none, but children (cards) will be auto */}
            {nodes.map(node => (
                <div
                    key={node.layoutId}
                    className="absolute pointer-events-auto"
                    style={{
                        left: node.x,
                        top: node.y,
                        width: node.width,
                        height: node.height,
                        // Ensure the card takes full space and handles its own layout
                    }}
                >
                    <NodeCard
                        node={node as any} // Cast to FlowNode compatibility if needed, VisualNode extends FlowNode usually
                        canDrag={true}
                        definition={definitions[node.type]}
                    // We might need to map 'node' properties if VisualNode is strictly layout
                    // But usually VisualNode = FlowNode + x,y,width,height
                    />
                </div>
            ))}
        </div>
    );
};
