import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useVelocity, animate } from 'framer-motion';

interface PhysicsOverlayProps {
    children: React.ReactNode;
    isDropping: boolean;
    pointerX?: number;
    isReturning?: boolean;
    returnPosition?: { x: number; y: number } | null;
    returnNodeId?: string | null; // NEW: For dynamic position tracking
}

/**
 * PhysicsOverlayWrapper - Adds realistic physics to dragged nodes
 */
export const PhysicsOverlayWrapper = ({
    children,
    isDropping,
    pointerX = 0,
    isReturning = false,
    returnPosition = null,
    returnNodeId = null
}: PhysicsOverlayProps) => {
    const containerRef = useRef<HTMLDivElement>(null);

    // Motion values для позиции
    const motionX = useMotionValue(0);
    const motionY = useMotionValue(0);
    const opacity = useMotionValue(1);

    // Physics rotation
    const x = useMotionValue(0);
    useEffect(() => {
        x.set(pointerX);
    }, [pointerX, x]);

    const velocityX = useVelocity(x);
    const rotateRaw = useTransform(velocityX, [-1000, 1000], [8, -8]);

    const springConfig = isDropping || isReturning
        ? { stiffness: 300, damping: 40, mass: 0.8, restDelta: 0.0001 }
        : { stiffness: 150, damping: 15, mass: 0.8 };

    const rotate = useSpring(rotateRaw, springConfig);
    const scale = useSpring(1, isDropping || isReturning ? { stiffness: 400, damping: 40 } : springConfig);

    useEffect(() => {
        if (!isDropping && !isReturning) {
            scale.set(1.02);
            opacity.set(1);
        }
    }, [scale, opacity, isDropping, isReturning]);

    useEffect(() => {
        if (isDropping) {
            rotate.set(0);
            scale.set(1);
        }
    }, [isDropping, rotate, scale]);

    // КАСТОМНАЯ АНИМАЦИЯ ВОЗВРАТА с динамическим отслеживанием позиции ноды
    useEffect(() => {
        if (isReturning && returnNodeId && containerRef.current) {
            let animationId: number;
            let fadeStarted = false;
            const startTime = Date.now();

            // Функция для обновления целевой позиции каждый кадр
            const updateTarget = () => {
                const nodeElement = document.querySelector(`[data-node-id="${returnNodeId}"]`);
                if (!nodeElement || !containerRef.current) {
                    animationId = requestAnimationFrame(updateTarget);
                    return;
                }

                const nodeRect = nodeElement.getBoundingClientRect();
                const overlayRect = containerRef.current.getBoundingClientRect();

                // Вычисляем дельту от текущей позиции overlay (без учета текущего motionX/Y)
                // до актуальной позиции ноды
                const baseX = overlayRect.left - motionX.get();
                const baseY = overlayRect.top - motionY.get();

                const targetDeltaX = nodeRect.left - baseX;
                const targetDeltaY = nodeRect.top - baseY;

                // Плавно обновляем motion values
                motionX.set(motionX.get() + (targetDeltaX - motionX.get()) * 0.15);
                motionY.set(motionY.get() + (targetDeltaY - motionY.get()) * 0.15);

                // Fade out после 300ms
                const elapsed = Date.now() - startTime;
                if (elapsed > 300 && !fadeStarted) {
                    fadeStarted = true;
                    animate(opacity, 0, { duration: 0.2, ease: 'easeOut' });
                }

                // Продолжаем до конца анимации (500ms)
                if (elapsed < 500) {
                    animationId = requestAnimationFrame(updateTarget);
                }
            };

            // Стартуем
            rotate.set(0);
            scale.set(1);
            updateTarget();

            return () => {
                if (animationId) {
                    cancelAnimationFrame(animationId);
                }
            };
        } else if (!isReturning) {
            motionX.set(0);
            motionY.set(0);
            opacity.set(1);
        }
    }, [isReturning, returnNodeId, motionX, motionY, opacity, rotate, scale]);

    return (
        <motion.div
            ref={containerRef}
            style={{
                rotate,
                scale,
                x: motionX,
                y: motionY,
                opacity,
                transformOrigin: "top center",
                willChange: "transform, opacity"
            }}
        >
            {children}
        </motion.div>
    );
};
