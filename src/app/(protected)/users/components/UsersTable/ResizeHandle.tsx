"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";

interface ResizeHandleProps {
    // We now receive the CURRENT width to calculate absolute new width
    width?: number;
    // We emit the NEW calculated width, not a delta
    onResize: (newWidth: number) => void;
    onReset?: () => void;
    className?: string; // Additional classes
}

export function ResizeHandle({ width, onResize, onReset, className }: ResizeHandleProps) {
    const [isHovered, setIsHovered] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    // Ref to hold mutable drag state to avoid closure staleness
    const dragRef = useRef({
        startX: 0,
        startWidth: 0,
        rafId: 0
    });

    const onPointerDown = (e: React.PointerEvent) => {
        // 1. Prevent Sorting
        e.stopPropagation();
        e.preventDefault();

        // 2. Capture Pointer (The modern way to handle drags)
        // This ensures we get events even if mouse leaves the window or hits an iframe
        (e.target as Element).setPointerCapture(e.pointerId);

        setIsDragging(true);

        // 3. Initialize Drag State
        dragRef.current.startX = e.clientX;
        dragRef.current.startWidth = width || 150; // Fallback if undefined

        // 4. Style Locks
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
    };

    const onPointerMove = (e: React.PointerEvent) => {
        if (!isDragging) return;
        e.stopPropagation();

        // Throttle with RAF
        if (dragRef.current.rafId) cancelAnimationFrame(dragRef.current.rafId);

        dragRef.current.rafId = requestAnimationFrame(() => {
            const currentX = e.clientX;
            // Calculate TOTAL delta from start
            const delta = currentX - dragRef.current.startX;

            // Absolute new width
            const newWidth = Math.max(50, dragRef.current.startWidth + delta);

            onResize(newWidth);
        });
    };

    const onPointerUp = (e: React.PointerEvent) => {
        if (!isDragging) return;
        e.stopPropagation();

        (e.target as Element).releasePointerCapture(e.pointerId);

        setIsDragging(false);
        if (dragRef.current.rafId) cancelAnimationFrame(dragRef.current.rafId);

        // Cleanup Styles
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
    };

    return (
        <div
            className={`absolute right-0 top-0 bottom-0 w-3 cursor-col-resize flex justify-center z-20 group touch-none ${className || ""}`}
            style={{ transform: "translateX(50%)" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            // Also handle mouse enter/leave for visual feedback
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onDoubleClick={(e) => { e.stopPropagation(); onReset?.(); }}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Visual Strip */}
            <div
                className={`
                w-1 h-full rounded-full transition-all duration-200 delay-75
                ${isDragging ? "bg-primary w-[3px] opacity-100" : ""}
                ${!isDragging && isHovered ? "bg-primary/50 w-[3px]" : "bg-border/60 w-[1px]"}
            `}
            />
        </div>
    );
}
