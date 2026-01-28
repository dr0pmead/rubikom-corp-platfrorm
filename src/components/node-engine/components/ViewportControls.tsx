"use client";

import React, { memo } from 'react';
import { useReactFlow } from '@xyflow/react';
import { Button, Icon } from '@gravity-ui/uikit';
import { Plus, Minus, Arrows3RotateLeft, Lock, LockOpen } from '@gravity-ui/icons';
// Note: Gravity UI might not have a "FitView" icon directly, using Arrows3RotateLeft as placeholder or similar.
// Let's use generic zoom/fit icons.

export const ViewportControls = memo(() => {
    const { zoomIn, zoomOut, fitView } = useReactFlow();
    const [locked, setLocked] = React.useState(false);

    return (
        <div className="flex flex-col gap-1 p-1 bg-surface border border-border rounded-lg shadow-xl backdrop-blur-md">
            <Button size="l" view="flat" onClick={() => zoomIn({ duration: 300 })}>
                <Icon data={Plus} size={16} />
            </Button>
            <Button size="l" view="flat" onClick={() => zoomOut({ duration: 300 })}>
                <Icon data={Minus} size={16} />
            </Button>
            <Button size="l" view="flat" onClick={() => fitView({ duration: 300 })}>
                <Icon data={Arrows3RotateLeft} size={16} /> {/* Placeholder for Fit */}
            </Button>
            <div className="h-[1px] w-full bg-border my-0.5" />
            <Button size="l" view="flat" onClick={() => setLocked(!locked)} selected={locked}>
                <Icon data={locked ? Lock : LockOpen} size={16} />
            </Button>
        </div>
    );
});
