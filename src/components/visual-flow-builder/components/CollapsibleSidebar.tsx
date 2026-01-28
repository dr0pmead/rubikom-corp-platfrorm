"use client";

import React, { useState, useMemo } from 'react';
import { Text, Icon } from '@gravity-ui/uikit';
import { ChevronRight } from '@gravity-ui/icons';
// import { useDraggable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { useFlowStore } from '../store';
import { useNodeCatalog } from '../store/catalog';
import { RegistryGroup } from '../registry/types'; // Or just infer

export const CollapsibleSidebar = ({ onDragStart }: { onDragStart: (type: any, e: any) => void }) => {
    // 1. Get Domain Context & Extensions
    const extensions = useFlowStore(s => s.extensions);

    // Dynamic groups from Catalog Store
    const rawGroups = useNodeCatalog(s => s.groups);

    // 2. Sort Groups
    const groups = useMemo(() => {
        const ORDER = ['logic', 'action', 'trigger', 'utility'];
        return Object.entries(rawGroups).map(([id, items]) => ({
            id,
            title: id.charAt(0).toUpperCase() + id.slice(1),
            items
        })).sort((a, b) => { // ...Same sort logic...
            const idxA = ORDER.indexOf(a.id);
            const idxB = ORDER.indexOf(b.id);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.title.localeCompare(b.title);
        });
    }, [rawGroups]);

    // 3. Conditional Render: Palette Extension
    if (extensions.palette === false) return null;

    return (
        <aside
            className="pointer-events-auto w-[280px] bg-surface rounded-[24px] p-3 flex flex-col gap-1"
            style={{ boxShadow: '0 4px 16px 0 rgb(0 0 0 / 0.08)' }}
        >
            {groups.map(group => (
                <SidebarGroup key={group.id} group={group} onDragStart={onDragStart} />
            ))}
        </aside>
    );
};

interface SidebarGroupProps {
    group: RegistryGroup;
    onDragStart: (type: any, e: any) => void;
}

const SidebarGroup = ({ group, onDragStart }: SidebarGroupProps) => {
    // Default open common groups
    const [isExpanded, setIsExpanded] = useState(true);

    return (
        <div className="rounded-[12px] overflow-hidden">
            {/* Group Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className={cn(
                    "w-full px-3 py-2.5 flex items-center gap-2 transition-all duration-200",
                    "menu-item-hover rounded-[12px]",
                    "text-left cursor-pointer"
                )}
            >
                <div
                    style={{
                        transform: `rotate(${isExpanded ? 90 : 0}deg)`,
                        transition: 'transform 0.2s'
                    }}
                    className="flex-shrink-0"
                >
                    <Icon data={ChevronRight} size={14} className="text-foreground/70" />
                </div>
                <Text className="text-foreground font-medium text-[13px] flex-1">
                    {group.title}
                </Text>
            </button>

            {/* Group Items */}
            {isExpanded && (
                <div
                    className={cn(
                        "overflow-hidden transition-all duration-200 ease-in-out",
                        isExpanded ? "opacity-100" : "opacity-0 h-0"
                    )}
                >
                    <div className="pl-2 pr-1 pb-1 space-y-0.5">
                        {group.items.map(key => (
                            <ConnectedSidebarItem key={key} type={key} onDragStart={onDragStart} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

interface SidebarItemProps {
    itemKey: string;
    def: any; // NodeRegistryItem
}

interface SidebarItemProps {
    itemKey: string;
    def: any; // NodeRegistryItem
    onDragStart: (type: any, e: any) => void;
}

// Wrapper to connect to store
const ConnectedSidebarItem = ({ type, onDragStart }: { type: string, onDragStart: any }) => {
    const def = useNodeCatalog(s => s.definitions[type]);
    if (!def) return null;
    return <SidebarItem itemKey={type} def={def} onDragStart={onDragStart} />;
};

interface SidebarItemProps {
    itemKey: string;
    def: any; // NodeDefinition
    onDragStart: (type: any, e: any) => void;
}

const SidebarItem = ({ itemKey, def, onDragStart }: SidebarItemProps) => {
    // const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ ... }); 
    const isDragging = false;

    const handlePointerDown = (e: React.PointerEvent) => {
        // e.preventDefault(); // Might block click? 
        // e.stopPropagation();
        onDragStart(def.type, e);
    };

    return (
        <div
            // ref={setNodeRef}
            // {...listeners}
            // {...attributes}
            onPointerDown={handlePointerDown}
            className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-[10px] transition-all duration-150",
                "menu-item-hover",
                "pointer-events-auto cursor-grab active:cursor-grabbing select-none", // Ensure pointer events & No Select
                isDragging && "opacity-50"
            )}
        >
            <div className="w-7 h-7 rounded-[8px] bg-surface-muted flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: def.bgColor, color: def.color }}
            >
                <Icon data={def.icon} size={16} />
            </div>
            <div className="flex flex-col min-w-0">
                <Text className="text-foreground/90 text-[13px] font-medium sidebar-label truncate">
                    {def.title || def.type}
                </Text>
                {def.description && (
                    <Text className="text-foreground/50 text-[11px] truncate">
                        {def.description}
                    </Text>
                )}
            </div>
        </div>
    );
};
