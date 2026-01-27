"use client";

import React, { useState, useMemo } from 'react';
import { Text, Icon } from '@gravity-ui/uikit';
import { ChevronRight } from '@gravity-ui/icons';
// import { useDraggable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { useFlowStore } from '../store';
import { getRegistryGroups, getNodeDefinition } from '../registry';
import { RegistryGroup } from '../registry/types';

export const CollapsibleSidebar = ({ onDragStart }: { onDragStart: (type: any, e: any) => void }) => {
    const editorMode = useFlowStore(s => s.editorMode);

    // Dynamic groups based on active mode
    const groups = useMemo(() => getRegistryGroups(editorMode), [editorMode]);

    return (
        <aside
            className="pointer-events-auto w-[280px] bg-surface rounded-[24px] p-3 flex flex-col gap-1 overflow-y-auto scrollbar-hide"
            style={{
                boxShadow: '0 4px 16px 0 rgb(0 0 0 / 0.08)',
                maxHeight: 'calc(100vh - 48px)'
            }}
        >
            {groups.map(group => (
                <SidebarGroup key={group.id} group={group} mode={editorMode} onDragStart={onDragStart} />
            ))}
        </aside>
    );
};

interface SidebarGroupProps {
    group: RegistryGroup;
    mode: string;
}

interface SidebarGroupProps {
    group: RegistryGroup;
    mode: string;
    onDragStart: (type: any, e: any) => void;
}

const SidebarGroup = ({ group, mode, onDragStart }: SidebarGroupProps) => {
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
                    "text-left"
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
                        {group.items.map(key => {
                            const def = getNodeDefinition(key, mode);
                            if (!def) return null;
                            return <SidebarItem key={key} itemKey={key} def={def} onDragStart={onDragStart} />;
                        })}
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
            <div className="w-7 h-7 rounded-[8px] bg-surface-muted flex items-center justify-center flex-shrink-0">
                <Icon data={def.icon} size={16} className="text-foreground/70" />
            </div>
            <div className="flex flex-col min-w-0">
                <Text className="text-foreground/90 text-[13px] font-medium sidebar-label truncate">
                    {def.label}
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
