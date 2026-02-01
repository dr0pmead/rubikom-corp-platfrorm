
"use client";

import React from 'react';
import { MetaFlowBuilder } from '@/components/visual-flow-builder';

export default function FlowTestPage() {
    return (
        <div className="w-full h-screen bg-black">
            <MetaFlowBuilder context="loyalty" />
        </div>
    );
}
