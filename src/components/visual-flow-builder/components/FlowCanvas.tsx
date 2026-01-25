'use client';

import React, { useRef, useState } from 'react';
import { useFlowStore } from '../store';
import { FlowRenderer } from '../engine/renderer';
import { cn } from '@/lib/utils';

export const FlowCanvas = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const [cameraPosition, setCameraPosition] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const dragStartPos = useRef({ x: 0, y: 0, cameraX: 0, cameraY: 0 });

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();

        if (e.ctrlKey || e.metaKey) {
            // Zoom
            const delta = -e.deltaY * 0.001;
            setZoom(prev => Math.min(Math.max(prev + delta, 0.5), 2));
        } else {
            // Pan - simple, no boundaries for now
            setCameraPosition(prev => ({
                x: prev.x - e.deltaX,
                y: prev.y - e.deltaY
            }));
        }
    };

    const handlePointerDown = (e: React.PointerEvent) => {
        // Only start camera drag if clicking on the background (not on nodes)
        const target = e.target as HTMLElement;
        const isBackground = target === containerRef.current ||
            !target.closest('[role="button"]');

        if (isBackground) {
            setIsDragging(true);
            dragStartPos.current = {
                x: e.clientX,
                y: e.clientY,
                cameraX: cameraPosition.x,
                cameraY: cameraPosition.y
            };
        }
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isDragging) return;

        const deltaX = e.clientX - dragStartPos.current.x;
        const deltaY = e.clientY - dragStartPos.current.y;

        setCameraPosition({
            x: dragStartPos.current.cameraX + deltaX,
            y: dragStartPos.current.cameraY + deltaY
        });
    };

    const handlePointerUp = () => {
        setIsDragging(false);
    };

    return (
        <div
            ref={containerRef}
            className={cn(
                "w-full h-full bg-[#f5f5f5] dark:bg-background relative overflow-hidden touch-none",
                isDragging ? "cursor-grabbing" : "cursor-grab"
            )}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
        >
            {/* Camera View */}
            <div
                ref={contentRef}
                className="flex items-center justify-center origin-center absolute inset-0 w-full h-full pointer-events-none will-change-transform"
                style={{
                    transform: `translate(${cameraPosition.x}px, ${cameraPosition.y}px) scale(${zoom})`,
                    transition: isDragging ? 'none' : 'transform 0.1s ease-out'
                }}
            >
                {/* Visual Grid */}
                <div
                    className="absolute inset-[-5000px] opacity-[0.03] bg-repeat -z-10"
                    style={{
                        backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
                        backgroundSize: '24px 24px'
                    }}
                />

                {/* Flow Content */}
                <div className="relative pointer-events-auto">
                    <FlowRenderer nodeId="root" />
                </div>
            </div>
        </div>
    );
};
