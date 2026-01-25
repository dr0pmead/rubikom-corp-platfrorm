'use client';

import React from 'react';
import { useFlowStore } from '../store';
import { ProcessNode } from '../components/ProcessNode';
import { InsertZone } from '../components/InsertZone';
import { ConnectionLine } from '../components/ConnectionLine';

interface FlowRendererProps {
    nodeId?: string;
}

const FlowRendererComponent = ({ nodeId }: FlowRendererProps) => {
    // Subscribe directly to the node data to ensure re-render on mutation
    const node = useFlowStore(state => state.nodes[nodeId!]);

    // Base Case: No node
    if (!nodeId || !node) return null;

    // Recursive render: Node -> InsertZone -> NextNode
    return (
        <div className="flex flex-col items-center">
            {/* The Node Card with exit animation */}
            <ProcessNode key={node.id} node={node} />

            {node.next && (
                <>
                    {/* Drop Zone between execution steps */}
                    <InsertZone afterNodeId={node.id} />

                    {/* Recursive Call */}
                    <FlowRenderer nodeId={node.next} />
                </>
            )}

            {(!node.next && node.type !== 'end') && (
                <>
                    <InsertZone afterNodeId={node.id} />
                    <div className="p-4 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-500 dark:text-zinc-500 text-sm mt-4">
                        End of Flow
                    </div>
                </>
            )}
        </div>
    );
};

// Memoize to prevent re-renders during camera movement
export const FlowRenderer = React.memo(FlowRendererComponent, (prev, next) => {
    // Only re-render if nodeId changes
    return prev.nodeId === next.nodeId;
});
