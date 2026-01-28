import React from 'react';
import { Icon, Button } from '@gravity-ui/uikit';
import { cn } from '@/lib/utils';
import { Gear, CirclePlus, TrashBin, Xmark } from '@gravity-ui/icons';
import { useFlowStore } from '../store';
import type { FlowNode } from '../types';
import { DEFAULT_DEFINITIONS, NodeDefinition } from './universal/GenericNode.definition';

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
}

export const NodeCard = ({ node, canDrag = true, isOverlay = false, isPlaceholder = false, onOpenSettings, onDelete, onInlineRename, definition }: NodeCardProps) => {

    // 1. Resolve Definition (Prop -> Registry -> Fallback)
    const def = definition || DEFAULT_DEFINITIONS[node.type] || DEFAULT_DEFINITIONS['action'];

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
    // In 'structure' mode, settings might be limited or different, but generally allowed
    const showSettings = !isReadOnly && canDrag && !isOverlay && (def.hasSettings !== false);

    // Delete: Same as settings
    const showDelete = showSettings && !isStartEnd;

    // Inline Edit: Disable in ReadOnly
    const canInlineEdit = !isReadOnly && showSettings;

    // 4. Inline Editing State
    const [isEditing, setIsEditing] = React.useState(false);
    const [editValue, setEditValue] = React.useState(title);
    const inputRef = React.useRef<HTMLInputElement>(null);

    // Sync title updates if not editing
    React.useEffect(() => {
        if (!isEditing) setEditValue(title);
    }, [title, isEditing]);

    const handleRenameStart = (e: React.MouseEvent) => {
        if (!showSettings) return; // Only editable nodes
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
        <div
            className={cn(
                "flow-node-card", // Custom Theme Class (globals.css)

                // Layout
                "w-[260px] relative group",
                "rounded-[12px]",
                "flex items-stretch",

                // Transitions
                "transition-all duration-200 ease-out",

                // State Overrides
                isPlaceholder && "!bg-transparent !opacity-40 !border-dashed !border-zinc-400 !shadow-none !border",
                isOverlay && !isPlaceholder && "!shadow-2xl scale-105 z-50 ring-2 ring-blue-500/20"
            )}
        >
            {/* 1. Drag Handle (Left Side) */}
            {showDragHandle && (
                <div
                    className={cn(
                        "drag-handle", // Marker class for hit-testing
                        "w-7 flex items-center justify-center cursor-grab active:cursor-grabbing",
                        "border-r border-[var(--flow-node-border)]",
                        "text-[var(--flow-node-text-secondary)] hover:text-[var(--flow-node-text-primary)] hover:bg-[var(--flow-node-border)]/50",
                        "rounded-l-[12px] transition-colors"
                    )}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" className="opacity-50 group-hover:opacity-100">
                        <path d="M8 5C8 3.89543 8.89543 3 10 3C11.1046 3 12 3.89543 12 5V19C12 20.1046 11.1046 21 10 21C8.89543 21 8 20.1046 8 19V5Z" />
                        <path d="M14 5C14 3.89543 14.8954 3 16 3C17.1046 3 18 3.89543 18 5V19C18 20.1046 17.1046 21 16 21C14.8954 21 14 20.1046 14 19V5Z" />
                    </svg>
                </div>
            )}

            {/* Content Container */}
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

                {/* 4. Actions: Settings or Custom Actions */}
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
                            className="!w-6 !h-6 !p-0 transition-opacity flex items-center justify-center"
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

            {/* 5. Floating Delete Action (Cross in Corner - Hover Only) */}
            {showDelete && (
                <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 scale-90 hover:scale-100">
                    <Button
                        view="normal" // Solid background
                        size="xs"
                        className="!w-5 !h-5 !p-0 rounded-full flex items-center justify-center !bg-red-500 hover:!bg-red-600 !text-white !border-2 !border-white dark:!border-zinc-900 shadow-sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete?.(node.id);
                        }}
                    >
                        <Icon data={Xmark} size={10} />
                    </Button>
                </div>
            )}
        </div>

    );
};
