
import React, { memo } from 'react';
import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath, useReactFlow } from '@xyflow/react';
import { Icon } from '@gravity-ui/uikit';
import { Plus } from '@gravity-ui/icons';

// We'll use a straight path or bezier? User screenshot shows straight.
// But React Flow standard is Bezier. Let's use SmoothStep (orthogonal) which matches workflows better.
import { getSmoothStepPath } from '@xyflow/react';

export const WorkflowEdge = memo(({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
}: EdgeProps) => {
    const [edgePath, labelX, labelY] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    });

    const { iconColor, ...otherStyle } = style as any;

    return (
        <>
            <BaseEdge path={edgePath} markerEnd={markerEnd} style={otherStyle} />
            <EdgeLabelRenderer>
                <div
                    style={{
                        position: 'absolute',
                        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                        // pointerEvents: 'all' is crucial for interaction
                        pointerEvents: 'all',
                    }}
                    className="nodrag nopan"
                >
                    {/* Drop Zone Target */}
                    {/* We make this a dedicated drop zone via class/data attr that we detect onDrop */}
                    <div
                        className="w-6 h-6 rounded-full bg-white border border-zinc-300 flex items-center justify-center hover:scale-125 transition-transform cursor-copy shadow-sm group"
                        data-edge-id={id} // Data attribute to identify this edge
                        data-role="edge-drop-zone"
                    >
                        <Icon data={Plus} className="text-zinc-400 group-hover:text-zinc-600" size={14} />
                    </div>
                </div>
            </EdgeLabelRenderer>
        </>
    );
});
