import { useRef, useCallback } from 'react';

interface VelocityVector {
    x: number;
    y: number;
    speed: number;
}

interface PointerPosition {
    x: number;
    y: number;
    timestamp: number;
}

/**
 * Hook to track pointer velocity during drag operations
 * Returns velocity vector (x, y) and total speed
 */
export function useDragVelocity() {
    const positionHistory = useRef<PointerPosition[]>([]);
    const maxHistoryLength = 5; // Keep last 5 positions for smoothing

    const updatePosition = useCallback((x: number, y: number) => {
        const now = performance.now();

        positionHistory.current.push({ x, y, timestamp: now });

        // Keep only recent history
        if (positionHistory.current.length > maxHistoryLength) {
            positionHistory.current.shift();
        }
    }, []);

    const getVelocity = useCallback((): VelocityVector => {
        const history = positionHistory.current;

        if (history.length < 2) {
            return { x: 0, y: 0, speed: 0 };
        }

        // Calculate velocity from first to last position in history
        const first = history[0];
        const last = history[history.length - 1];

        const deltaTime = (last.timestamp - first.timestamp) / 1000; // Convert to seconds

        if (deltaTime === 0) {
            return { x: 0, y: 0, speed: 0 };
        }

        const vx = (last.x - first.x) / deltaTime;
        const vy = (last.y - first.y) / deltaTime;
        const speed = Math.sqrt(vx * vx + vy * vy);

        return { x: vx, y: vy, speed };
    }, []);

    const reset = useCallback(() => {
        positionHistory.current = [];
    }, []);

    return {
        updatePosition,
        getVelocity,
        reset,
    };
}
