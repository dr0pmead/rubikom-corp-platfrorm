"use client";

import React, { useRef, useEffect, useMemo } from 'react';
import { LayoutAnchor } from '../engine/LayoutEngine.types';
import { useNodeCatalog } from '../store/catalog';
import { Text, Icon } from '@gravity-ui/uikit';

interface InsertNodeMenuProps {
    anchor: LayoutAnchor;
    onSelect: (type: string) => void;
    onClose: () => void;
}

export const InsertNodeMenu = ({ anchor, onSelect, onClose }: InsertNodeMenuProps) => {
    const menuRef = useRef<HTMLDivElement>(null);
    const rawGroups = useNodeCatalog(s => s.groups);
    const definitions = useNodeCatalog(s => s.definitions);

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

    const groups = useMemo(() => {
        const ORDER = ['logic', 'action', 'trigger', 'utility'];
        return Object.entries(rawGroups).map(([id, items]) => ({
            id,
            title: id.charAt(0).toUpperCase() + id.slice(1),
            items
        })).sort((a, b) => {
            const idxA = ORDER.indexOf(a.id);
            const idxB = ORDER.indexOf(b.id);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.title.localeCompare(b.title);
        });
    }, [rawGroups]);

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
            {groups.map(group => (
                <div key={group.id} className="py-1">
                    <Text className="px-2 pb-1 text-[9px] uppercase text-zinc-400">
                        {group.title}
                    </Text>
                    {group.items.map(type => {
                        const def = definitions[type];
                        if (!def) return null;
                        return (
                            <button
                                key={type}
                                onClick={() => onSelect(type)}
                                className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors text-left w-full hover:bg-zinc-50 dark:hover:bg-zinc-800"
                            >
                                <span
                                    className="w-5 h-5 rounded-md flex items-center justify-center"
                                    style={{ backgroundColor: def.bgColor, color: def.color }}
                                >
                                    <Icon data={def.icon} size={12} />
                                </span>
                                {def.title || type}
                            </button>
                        );
                    })}
                </div>
            ))}
        </div>
    );
};
