import type { Modifier } from '@dnd-kit/core';

/**
 * Custom modifier to restrict dragging within canvas bounds
 * Creates a "rubber band" effect at edges
 */
export const restrictToCanvas: Modifier = ({ transform, draggingNodeRect, windowRect }) => {
    if (!draggingNodeRect || !windowRect) {
        return transform;
    }

    const padding = 20; // Padding from edges

    // Calculate bounds
    const minX = padding;
    const minY = padding;
    const maxX = windowRect.width - draggingNodeRect.width - padding;
    const maxY = windowRect.height - draggingNodeRect.height - padding;

    // Apply rubber band effect
    let x = transform.x;
    let y = transform.y;

    // Horizontal bounds with resistance
    if (x < minX) {
        x = minX + (x - minX) * 0.1; // 90% resistance
    } else if (x > maxX) {
        x = maxX + (x - maxX) * 0.1;
    }

    // Vertical bounds with resistance
    if (y < minY) {
        y = minY + (y - minY) * 0.1;
    } else if (y > maxY) {
        y = maxY + (y - maxY) * 0.1;
    }

    return {
        ...transform,
        x,
        y,
    };
};
