
import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Text } from '@gravity-ui/uikit';

export const EndNode = memo(({ data, selected }: any) => {
    return (
        <div className={`
        px-6 py-2 rounded-full border-2 transition-all min-w-[120px] text-center
        ${selected ? 'border-[var(--ui-color-accent-main)] ring-2 ring-[var(--ui-color-accent-main-alpha-20)]' : 'border-[#8CC152]'}
        bg-[#EAF6E3]
    `}>
            {/* Only Target handle (Top) */}
            <Handle
                type="target"
                position={Position.Top}
                className="!bg-[#8CC152] !w-3 !h-3 !border-2 !border-white"
            />

            <Text variant="body-2" className="text-[#5B8930] font-bold uppercase tracking-wider">
                {data.label || 'Конец'}
            </Text>
        </div>
    );
});
