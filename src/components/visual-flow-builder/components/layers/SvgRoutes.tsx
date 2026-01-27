import React from 'react';
import { LayoutRoute } from '../engine/LayoutEngine.types';

export const SvgRoutes = ({ routes }: { routes: LayoutRoute[] }) => {

    const toPath = (points: { x: number; y: number }[]) => {
        if (points.length === 0) return '';
        return `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}`;
    };

    return (
        <svg className="absolute inset-0 pointer-events-none overflow-visible w-full h-full z-0">
            {routes.map(route => {
                const isBus = route.type === 'bus';
                const isLoopBack = route.type === 'loop-back';

                return (
                    <path
                        key={route.id}
                        d={toPath(route.points)}
                        fill="none"
                        stroke={isBus ? "#94a3b8" : "#cbd5e1"} // Bus darker (slate-400), Route lighter (zinc-300)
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
