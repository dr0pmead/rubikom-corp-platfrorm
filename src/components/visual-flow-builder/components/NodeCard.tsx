import React from 'react';
import { Icon, Button } from '@gravity-ui/uikit';
import { cn } from '@/lib/utils';
import { Gear, CirclePlus, TrashBin, Xmark, Minus } from '@gravity-ui/icons';
import { useFlowStore } from '../store';
import type { FlowNode } from '../types';
import { DEFAULT_DEFINITIONS, NodeDefinition } from './universal/GenericNode.definition';
import { CollapsedGroupBody } from './CollapsedGroupBody';
import { NodeActionDrawer } from './NodeActionDrawer';
import { motion } from 'framer-motion';

export interface NodeCardProps {
    node: FlowNode;
    canDrag?: boolean;
    isOverlay?: boolean;
    isPlaceholder?: boolean;
    onOpenSettings?: (nodeId: string) => void;
    onDelete?: (nodeId: string) => void;
    onInlineRename?: (nodeId: string, title: string) => void;
    // Optional Override
    definition?: NodeDefinition;
    selected?: boolean;
}

export const NodeCard = ({ node, canDrag = true, isOverlay = false, isPlaceholder = false, onOpenSettings, onDelete, onInlineRename, definition, selected = false }: NodeCardProps) => {

    // 1. Resolve Definition (Prop -> Registry -> Fallback)
    const def = definition || DEFAULT_DEFINITIONS[node.type] || DEFAULT_DEFINITIONS['action'];

    // UI State
    const isDragging = useFlowStore(s => s.isDragging);

    // 2. Resolve Values
    const IconComponent = node.data.icon || def.icon || CirclePlus;
    const title = def.getTitle ? def.getTitle(node.data) : (node.data.title || "Action");
    // Description: Check data first, then definition function/string if exists
    const description = node.data.description || (def.getDescription ? def.getDescription(node.data) : undefined);

    const finalColor = def.color;
    const finalBg = def.bgColor;

    // 3. Resolve Flags
    // 3. Resolve Flags based on Architecture Mode
    const archMode = useFlowStore(s => s.archMode);

    // Constraints
    const isReadOnly = archMode === 'readonly' || archMode === 'visualization';
    const isStructure = archMode === 'structure'; // Structure might allow drag but has different rules

    // CRITICAL: Start/End nodes are never draggable (locked anchors)
    const isStartEnd = node.type === 'start' || node.type === 'end';

    // Drag: Allowed if passed by prop AND not ReadOnly AND not Start/End AND def allows it
    const showDragHandle = !isReadOnly && canDrag && !isOverlay && !isStartEnd && (def.canDrag !== false);

    // Settings: Allowed if not ReadOnly AND not Overlay AND def has settings
    const showSettings = !isReadOnly && canDrag && !isOverlay && (def.hasSettings !== false);

    // Delete: Allowed for all nodes except Start/End (and ReadOnly)
    const showDelete = !isReadOnly && !isStartEnd && !isOverlay;

    // Inline Edit: Disable in ReadOnly, but allow for all other nodes (except Start/End ideally handled by component logic, but here we just flag it possible)
    const canInlineEdit = !isReadOnly && !isStartEnd;

    // 4. Inline Editing State
    const [isEditing, setIsEditing] = React.useState(false);
    const [editValue, setEditValue] = React.useState(title);
    const inputRef = React.useRef<HTMLInputElement>(null);

    // Sync title updates if not editing
    React.useEffect(() => {
        if (!isEditing) setEditValue(title);
    }, [title, isEditing]);

    const handleRenameStart = (e: React.MouseEvent) => {
        if (!canInlineEdit) return; // FIX: Use relaxed check instead of strict settings check
        e.stopPropagation();
        setIsEditing(true);
        // Focus happens via autoFocus on input
    };

    const handleRenameSubmit = () => {
        setIsEditing(false);
        if (editValue.trim() !== title) {
            onInlineRename?.(node.id, editValue.trim());
        }
    };

    const handleRenameCancel = () => {
        setIsEditing(false);
        setEditValue(title);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.stopPropagation();
            handleRenameSubmit();
        } else if (e.key === 'Escape') {
            e.stopPropagation();
            handleRenameCancel();
        }
    };

    // Commercial Style: 
    // - Dark/Neutral Surface by default (via .flow-node-card)
    // - Specific colored icons/status
    // - Drag Handle for interaction

    return (
        <motion.div
            className="relative group/node-wrapper w-fit flex flex-col items-center"
            initial="idle"
            whileHover="hover"
            animate={selected ? "hover" : "idle"} // Force open if selected
        >
            {/* HOVER HIT AREA (Invisible padding for easier access) */}
            {/* Z-Index: -20 to be BEHIND the Drawer (-10) so buttons work. pointer-events-auto triggers parent hover. */}
            <div className="absolute -inset-8 -z-20 bg-transparent pointer-events-auto" />

            {/* 0. ACTION DRAWER (Slides Out Top) */}
            {/* Z-Index: 0 (Behind Card which is Z-10) */}
            {/* Hide if Start/End OR if Collapsed OR if Dragging (to prevent distraction) */}
            {!isStartEnd && !node.data.isCollapsed && !isDragging && (
                <NodeActionDrawer
                    nodeId={node.id}
                    width={260}
                    canCollapse={def.canCollapse}
                    isCollapsed={node.data.isCollapsed}
                    showDelete={showDelete}
                    onDelete={onDelete}
                    showSettings={showSettings}
                    onOpenSettings={onOpenSettings}
                />
            )}

            <div
                className={cn(
                    "flow-node-card group", // Custom Theme Class (globals.css)


                    // Layout
                    "w-[260px] relative z-10 h-[64px]", // Fixed Height ensuring no stretch
                    "rounded-[12px]",
                    "flex items-stretch",

                    // Transitions
                    "transition-all duration-200 ease-out",

                    // State Overrides
                    isPlaceholder && "!bg-transparent !opacity-40 !border-dashed !border-zinc-400 !shadow-none !border",
                    isOverlay && !isPlaceholder && "!shadow-2xl scale-105 z-50 ring-2 ring-blue-500/20",
                )}
            >
                {/* 1. Drag Handle REMOVED per user request */}

                {/* SELECTION OVERLAY (Bypass box-shadow !important) */}
                {selected && (
                    <div className="absolute inset-0 rounded-[12px] border-2 border-blue-500 z-50 pointer-events-none shadow-[0_0_0_2px_rgba(59,130,246,0.3)]" />
                )}

                {/* CONTENT */}
                <div className="h-full flex flex-col relative z-20">
                    <div className={cn(
                        "flex-1 flex items-center gap-3 py-2.5 px-3",
                        isPlaceholder && "opacity-0"
                    )}>

                        {/* 2. Icon */}
                        <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                            style={{
                                backgroundColor: finalBg,
                                color: finalColor
                            }}
                        >
                            <Icon data={IconComponent} size={16} />
                        </div>

                        {/* 3. Text (With Inline Edit) */}
                        <div className="flex-1 min-w-0 flex flex-col justify-center mr-2">
                            {isEditing ? (
                                <input
                                    ref={inputRef}
                                    autoFocus
                                    className="bg-transparent text-[13px] font-semibold leading-tight w-full outline-none border-b border-primary/50 text-[var(--flow-node-text-primary)] p-0 m-0"
                                    value={editValue}
                                    onChange={(e) => setEditValue(e.target.value)}
                                    onBlur={handleRenameSubmit}
                                    onKeyDown={handleKeyDown}
                                    onClick={(e) => e.stopPropagation()}
                                    onMouseDown={(e) => e.stopPropagation()}
                                />
                            ) : (
                                <span
                                    className="text-[13px] font-semibold leading-tight truncate cursor-text"
                                    style={{ color: 'var(--flow-node-text-primary)' }}
                                    onDoubleClick={(e) => {
                                        if (canInlineEdit) handleRenameStart(e);
                                    }}
                                >
                                    {title}
                                </span>
                            )}

                            {description && !isEditing && (
                                <span
                                    className="text-[11px] font-medium mt-0.5 truncate"
                                    style={{ color: 'var(--flow-node-text-secondary)' }}
                                >
                                    {description}
                                </span>
                            )}
                        </div>

                        {/* 4. Actions: Settings Only (Minimize others) */}
                        {/* Custom Action: Add Branch */}
                        {def.canAddBranch && (
                            <div className="flex items-center gap-1">
                                <Button
                                    view="flat"
                                    size="xs"
                                    className="!w-6 !h-6 !p-0 transition-opacity flex items-center justify-center opacity-0 group-hover:opacity-100"
                                    style={{ color: 'var(--flow-node-text-secondary)' }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        useFlowStore.getState().addBranch(node.id);
                                    }}
                                >
                                    <Icon data={CirclePlus} size={14} />
                                </Button>
                            </div>
                        )}

                        {/* Standard Settings */}
                        {showSettings && (
                            <div className="flex items-center gap-1">
                                <Button
                                    view="flat"
                                    size="xs"
                                    className="!w-6 !h-6 !p-0 transition-opacity flex items-center justify-center opacity-0 group-hover:opacity-100"
                                    style={{ color: 'var(--flow-node-text-secondary)' }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenSettings?.(node.id);
                                    }}
                                >
                                    <Icon data={Gear} size={14} />
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

            </div>

            {/* Collapsed Group Body */}
            {node.data.isCollapsed && def.canCollapse && (
                <CollapsedGroupBody nodeId={node.id} />
            )}
        </motion.div>
    );
};
