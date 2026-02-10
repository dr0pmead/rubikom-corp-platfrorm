import React, { memo } from 'react';
import { motion, Variants } from 'framer-motion';
import { cn } from '@/lib/utils';

interface NodeShellProps {
    // Spatial
    x: number;
    y: number;
    width: number;
    height: number;

    // State
    isSelected?: boolean;
    isDragging?: boolean;

    // Content
    children: React.ReactNode;

    // Events
    onPointerDown?: (e: React.PointerEvent) => void;

    // Identity (for layoutId)
    layoutId?: string;
}

// --- UNIVERSAL KINEMATICS (Rule NODE-ANIM-01) ---
// Scale: 0 -> 1, Opacity: 0 -> 1
const MATERIALIZE_TRANSITION = {
    type: "spring" as const,
    damping: 25,
    stiffness: 400,
    mass: 0.8,
    restDelta: 0.001
};

const MOVE_TRANSITION = {
    type: "spring" as const,
    damping: 30,
    stiffness: 350,
    mass: 1
};

export const NodeShell = memo(({
    x, y, width, height,
    isSelected, isDragging,
    children,
    onPointerDown,
    layoutId
}: NodeShellProps) => {

    return (
        <motion.div
            layoutId={layoutId} // Framer Motion shared layout magic if needed
            initial={{ opacity: 0, scale: 0.8, x, y }}
            animate={{
                opacity: 1,
                scale: isDragging ? 1.05 : 1,
                x,
                y,
                zIndex: isDragging ? 50 : (isSelected ? 40 : 10)
            }}
            transition={isDragging ? undefined : MOVE_TRANSITION} // Instant on drag, smooth on layout update

            className={cn(
                "absolute flex flex-col items-center justify-center",
                "bg-white dark:bg-zinc-950",
                "border-2 rounded-xl transition-colors duration-200",
                "shadow-sm",
                isSelected ? "border-blue-500 ring-2 ring-blue-200 dark:ring-blue-900" : "border-zinc-200 dark:border-zinc-800",
                isDragging && "shadow-xl cursor-grabbing"
            )}
            style={{
                width,
                height,
                // Touch/Pointer handling
                touchAction: 'none',
                userSelect: 'none'
            }}
            onPointerDown={onPointerDown}
        >
            {/* Inner Content Container */}
            <div className="w-full h-full overflow-hidden rounded-[inherit] relative">
                {children}
            </div>

            {/* Selection/Hover Halo (Optional, can be CSS) */}
        </motion.div>
    );
});

NodeShell.displayName = 'NodeShell';
