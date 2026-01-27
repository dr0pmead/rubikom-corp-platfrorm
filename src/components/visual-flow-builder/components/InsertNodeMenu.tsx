"use client";

import React, { useRef, useEffect } from 'react';
import { LayoutAnchor } from '../engine/LayoutEngine.types';
import {
    Activity,
    GitBranch,
    Repeat,
    StopCircle
} from 'lucide-react';

interface InsertNodeMenuProps {
    anchor: LayoutAnchor;
    onSelect: (type: 'action' | 'condition' | 'loop' | 'end') => void;
    onClose: () => void;
}

export const InsertNodeMenu = ({ anchor, onSelect, onClose }: InsertNodeMenuProps) => {
    const menuRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    // Position menu near anchor
    // We render it inside the Canvas coordinate system? 
    // If rendered inside Zoomable canvas, it scales with zoom (Good or Bad?).
    // Usually Bad for menus (we want readable text).
    // But for MVP, inside canvas is easiest to position (x, y). 
    // We just invert scale if we want fixed size, but strict layout = simple.

    // Let's render absolute at anchor coordinates.

    const items = [
        { type: 'action', label: 'Action', icon: Activity, color: 'text-zinc-600 bg-white hover:bg-zinc-50' },
        { type: 'condition', label: 'Condition', icon: GitBranch, color: 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100' },
        { type: 'loop', label: 'Loop', icon: Repeat, color: 'text-orange-600 bg-orange-50 hover:bg-orange-100' },
        { type: 'end', label: 'End Flow', icon: StopCircle, color: 'text-red-600 bg-red-50 hover:bg-red-100' }
    ] as const;

    return (
        <div
            ref={menuRef}
            className="absolute z-50 flex flex-col gap-1 p-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl min-w-[140px] animate-in fade-in zoom-in-95 duration-100"
            style={{
                left: anchor.x + 16, // Visual offset
                top: anchor.y - 16
            }}
            onPointerDown={(e) => e.stopPropagation()} // Stop drag
        >
            <div className="px-2 py-1 text-[10px] uppercase font-bold text-zinc-400 select-none">
                Insert Node
            </div>
            {items.map(item => (
                <button
                    key={item.type}
                    onClick={() => onSelect(item.type)}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors text-left w-full ${item.color}`}
                >
                    <item.icon size={14} />
                    {item.label}
                </button>
            ))}
        </div>
    );
};
