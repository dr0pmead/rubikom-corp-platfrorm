import { useRef, useCallback, useState } from 'react';

interface CameraPhysicsConfig {
    mass?: number;
    stiffness?: number;
    damping?: number;
    sleepThreshold?: number;
    velocityThreshold?: number;
}

interface CameraPhysicsState {
    viewX: number;
    viewY: number;
    setTarget: (targetX: number, targetY: number) => void;
}

/**
 * Custom Camera Physics Hook
 * 
 * Implements a game loop pattern with requestAnimationFrame for smooth camera movement.
 * Uses critical damping spring model: F = -k(x - target) - c*velocity
 * 
 * @param config Physics configuration parameters
 * @returns Camera state and control functions
 */
export const useCameraPhysics = (config: CameraPhysicsConfig = {}): CameraPhysicsState => {
    const {
        mass = 0.8,
        stiffness = 350,
        damping = 40,
        sleepThreshold = 0.01,
        velocityThreshold = 0.1
    } = config;

    // Current view position (output)
    const [viewX, setViewX] = useState(0);
    const [viewY, setViewY] = useState(0);

    // Physics state (stored in refs to avoid re-renders)
    const stateRef = useRef({
        targetX: 0,
        targetY: 0,
        currentX: 0,
        currentY: 0,
        velocityX: 0,
        velocityY: 0,
        rafId: null as number | null,
        lastTime: performance.now()
    });

    // Game loop: Update physics and request next frame
    const tick = useCallback(() => {
        const state = stateRef.current;
        const now = performance.now();
        const deltaTime = Math.min((now - state.lastTime) / 1000, 0.016); // Cap at ~60fps
        state.lastTime = now;

        // Critical Damping Spring Physics
        // F = -k(x - target) - c*velocity
        // a = F / m
        // v += a * dt
        // x += v * dt

        // X-axis
        const deltaX = state.currentX - state.targetX;
        const forceX = -stiffness * deltaX - damping * state.velocityX;
        const accelX = forceX / mass;
        state.velocityX += accelX * deltaTime;
        state.currentX += state.velocityX * deltaTime;

        // Y-axis
        const deltaY = state.currentY - state.targetY;
        const forceY = -stiffness * deltaY - damping * state.velocityY;
        const accelY = forceY / mass;
        state.velocityY += accelY * deltaTime;
        state.currentY += state.velocityY * deltaTime;

        // Update React state (triggers re-render)
        setViewX(state.currentX);
        setViewY(state.currentY);

        // Sleep check: Stop loop if settled
        const isSettled =
            Math.abs(deltaX) < sleepThreshold &&
            Math.abs(deltaY) < sleepThreshold &&
            Math.abs(state.velocityX) < velocityThreshold &&
            Math.abs(state.velocityY) < velocityThreshold;

        if (isSettled) {
            // Snap to target and stop
            state.currentX = state.targetX;
            state.currentY = state.targetY;
            state.velocityX = 0;
            state.velocityY = 0;
            setViewX(state.targetX);
            setViewY(state.targetY);
            state.rafId = null;
        } else {
            // Continue loop
            state.rafId = requestAnimationFrame(tick);
        }
    }, [mass, stiffness, damping, sleepThreshold, velocityThreshold]);

    // Set new target position and start/restart loop
    const setTarget = useCallback((targetX: number, targetY: number) => {
        const state = stateRef.current;
        state.targetX = targetX;
        state.targetY = targetY;

        // Start loop if not already running
        if (state.rafId === null) {
            state.lastTime = performance.now();
            state.rafId = requestAnimationFrame(tick);
        }
    }, [tick]);

    return {
        viewX,
        viewY,
        setTarget
    };
};
