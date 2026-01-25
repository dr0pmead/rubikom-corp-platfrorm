
import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Card, Text } from '@gravity-ui/uikit';

export const StartNode = memo(({ data, selected }: any) => {
    return (
        <div className={`
        px-6 py-2 rounded-full border-2 transition-all min-w-[120px] text-center
        ${selected ? 'border-[var(--ui-color-accent-main)] ring-2 ring-[var(--ui-color-accent-main-alpha-20)]' : 'border-[#8CC152]'}
        bg-[#EAF6E3]
    `}>
            <Text variant="body-2" className="text-[#5B8930] font-bold uppercase tracking-wider">
                {data.label || 'Начало'}
            </Text>

            {/* Only Source handle (Bottom) */}
            <Handle
                type="source"
                position={Position.Bottom}
                className="!bg-[#8CC152] !w-3 !h-3 !border-2 !border-white"
            />
        </div>
    );
});
