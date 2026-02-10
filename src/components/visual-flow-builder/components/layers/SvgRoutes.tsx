import React from 'react';
import { LayoutRoute } from '../../engine/LayoutEngine.types';

export const SvgRoutes = ({ routes }: { routes: LayoutRoute[] }) => {

    const toPath = (points: { x: number; y: number }[]) => {
        if (!points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))) {
            return '';
        }
        if (points.length < 2) return '';

        const radius = 16; // Turning radius
        let d = `M ${points[0].x},${points[0].y}`;

        for (let i = 1; i < points.length; i++) {
            const p0 = points[i - 1];
            const p1 = points[i];
            const p2 = points[i + 1];

            // If we have a next point, we might need a curve
            if (p2) {
                // Calculate distance to corner
                const dist1 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
                const dist2 = Math.hypot(p2.x - p1.x, p2.y - p1.y);

                // If segment is too short, just line to it (skip rounding)
                if (dist1 < radius * 2 || dist2 < radius * 2) {
                    d += ` L ${p1.x},${p1.y}`;
                    continue;
                }

                // Move to start of curve
                // Vector P0 -> P1
                const v1x = (p1.x - p0.x) / dist1;
                const v1y = (p1.y - p0.y) / dist1;
                const startX = p1.x - v1x * radius;
                const startY = p1.y - v1y * radius;

                d += ` L ${startX},${startY}`;

                // Curve to end of curve
                // Vector P1 -> P2
                const v2x = (p2.x - p1.x) / dist2;
                const v2y = (p2.y - p1.y) / dist2;
                const endX = p1.x + v2x * radius;
                const endY = p1.y + v2y * radius;

                // Quadratic Bezier: Control point is P1
                d += ` Q ${p1.x},${p1.y} ${endX},${endY}`;
            } else {
                // Last point, just line to it
                d += ` L ${p1.x},${p1.y}`;
            }
        }

        return d;
    };

    return (
        <svg className="absolute inset-0 pointer-events-none overflow-visible w-full h-full z-0">
            {routes.map(route => {
                const isBus = route.type === 'bus';
                const isLoopBack = route.type === 'loop-back';
                const d = toPath(route.points);
                if (!d) return null;

                return (
                    <path
                        key={route.id}
                        d={d}
                        fill="none"
                        stroke={isBus ? "var(--g-color-text-secondary)" : "var(--flow-line-color)"} // Bus = Text Secondary, Route = Custom Visible Flow Color
                        strokeWidth={isBus ? 3 : 2}
                        className={`transition-colors duration-300 ${isLoopBack ? 'stroke-indigo-300/50' : ''}`}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                );
            })}
        </svg>
    );
};
