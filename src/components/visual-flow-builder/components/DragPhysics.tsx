'use client';

import React, { useEffect, useRef } from 'react';
import {
    motion,
    useMotionValue,
    useSpring,
    useTransform
} from 'framer-motion';

interface DragPhysicsProps {
    children: React.ReactNode;
    isActive: boolean;
}

/**
 * Real 2D Pendulum Physics
 * Direct connection between mouse movement and node animation
 */
export const DragPhysics: React.FC<DragPhysicsProps> = ({
    children,
    isActive,
}) => {
    // Mouse position (raw input)
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    // Physics spring config - "Heavy weight on string"
    const springConfig = {
        stiffness: 80,   // Lower = more lag
        damping: 12,     // Lower = more swing
        mass: 1.5        // Higher = heavier
    };

    // Physics output (lagging position)
    const x = useSpring(mouseX, springConfig);
    const y = useSpring(mouseY, springConfig);

    // Calculate velocity manually for rotation
    const lastPos = useRef({ x: 0, y: 0, time: 0 });
    const velocityX = useMotionValue(0);

    // Rotation from velocity
    const rotateRaw = useTransform(velocityX, [-2000, 2000], [25, -25]);
    const rotate = useSpring(rotateRaw, { stiffness: 180, damping: 18 });

    // Scale
    const scale = useSpring(1, { stiffness: 300, damping: 30 });

    // Track mouse movement
    useEffect(() => {
        if (!isActive) {
            mouseX.set(0);
            mouseY.set(0);
            velocityX.set(0);
            scale.set(1);
            return;
        }

        // Reset on grab - start straight!
        scale.set(1.08);
        velocityX.set(0);  // Reset velocity so rotation starts at 0
        mouseX.set(0);
        mouseY.set(0);

        const handlePointerMove = (e: PointerEvent) => {
            const now = performance.now();
            const dt = now - lastPos.current.time;

            if (dt > 0 && dt < 100) {
                // Calculate velocity
                const vx = ((e.clientX - lastPos.current.x) / dt) * 1000;
                velocityX.set(vx);
            }

            // Update mouse position directly
            mouseX.set(e.movementX);
            mouseY.set(e.movementY);

            lastPos.current = { x: e.clientX, y: e.clientY, time: now };
        };

        window.addEventListener('pointermove', handlePointerMove);
        return () => window.removeEventListener('pointermove', handlePointerMove);
    }, [isActive, mouseX, mouseY, velocityX, scale]);

    return (
        <motion.div
            style={{
                x,
                y,
                scale,
                rotate,
                transformOrigin: 'top center',
                filter: 'drop-shadow(0 8px 20px rgba(0, 0, 0, 0.25))',
            }}
        >
            {children}
        </motion.div>
    );
};
