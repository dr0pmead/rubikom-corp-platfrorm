
import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { BaseNode } from '@/components/node-engine';
import { Person } from '@gravity-ui/icons';

// Example Custom Node
export const UserNode = memo(({ data, selected, ...rest }: any) => {
    return (
        <BaseNode
            {...rest}
            data={{ ...data, icon: Person }}
            selected={selected}
            className="w-[300px]"
        >
            <div className="text-sm text-zinc-400">
                User details content here.
            </div>

            {/* Handles */}
            <Handle type="target" position={Position.Top} className="!bg-[var(--ui-color-accent-main)] !w-3 !h-3" />
            <Handle type="source" position={Position.Bottom} className="!bg-[var(--ui-color-accent-main)] !w-3 !h-3" />
        </BaseNode>
    );
});
