"use client";

import React, { useCallback, useEffect, useState, memo } from "react";
import { ChevronRight } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface TreeNode {
    id: string;
    name: string;
    children?: TreeNode[];
    badge?: React.ReactNode;
}

export interface TreeViewProps {
    nodes: TreeNode[];
    selectedId?: string;
    onSelect: (id: string) => void;
    className?: string;
    defaultExpanded?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// TreeNodeItem Component (Simple, No Animations)
// ─────────────────────────────────────────────────────────────────────────────

interface TreeNodeItemProps {
    node: TreeNode;
    depth: number;
    expanded: Set<string>;
    onToggle: (id: string) => void;
    selectedId?: string;
    onSelect: (id: string) => void;
}

const TreeNodeItem = memo(function TreeNodeItem({
    node,
    depth,
    expanded,
    onToggle,
    selectedId,
    onSelect,
}: TreeNodeItemProps) {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expanded.has(node.id);
    const isSelected = selectedId === node.id;

    return (
        <div>
            {/* Tree Item Row */}
            <div
                className={cn(
                    "flex items-center gap-2 h-[36px] px-3 rounded-[8px] transition-colors",
                    "text-[14px] font-medium text-[#fafafa]",
                    isSelected ? "bg-[#3f3f46]" : "bg-[#27272a] hover:bg-[#3f3f46]"
                )}
                style={{ marginLeft: depth * 16 }}
                onClick={() => onSelect(node.id)}
            >
                {/* Expand/Collapse Button */}
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        if (hasChildren) onToggle(node.id);
                    }}
                    className={cn(
                        "h-5 w-5 flex items-center justify-center text-[#71717a] transition-transform",
                        !hasChildren && "opacity-0 pointer-events-none"
                    )}
                    style={{ transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)" }}
                >
                    <Icon data={ChevronRight} size={14} />
                </button>

                {/* Name */}
                <span className="truncate flex-1">{node.name}</span>

                {/* Badge */}
                {node.badge && <span className="ml-auto">{node.badge}</span>}
            </div>

            {/* Children */}
            {hasChildren && isExpanded && (
                <div className="mt-1 space-y-1">
                    {node.children!.map((child) => (
                        <TreeNodeItem
                            key={child.id}
                            node={child}
                            depth={depth + 1}
                            expanded={expanded}
                            onToggle={onToggle}
                            selectedId={selectedId}
                            onSelect={onSelect}
                        />
                    ))}
                </div>
            )}
        </div>
    );
});

// ─────────────────────────────────────────────────────────────────────────────
// TreeView Component (Main Export)
// ─────────────────────────────────────────────────────────────────────────────

export function TreeView({
    nodes,
    selectedId,
    onSelect,
    className,
    defaultExpanded = [],
}: TreeViewProps) {
    const [expanded, setExpanded] = useState<Set<string>>(
        () => new Set(defaultExpanded)
    );

    const handleToggle = useCallback((id: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, []);

    // Auto-expand to show selected node
    useEffect(() => {
        if (!selectedId) return;

        const findPath = (nodes: TreeNode[], targetId: string, path: string[] = []): string[] | null => {
            for (const node of nodes) {
                if (node.id === targetId) return path;
                if (node.children) {
                    const result = findPath(node.children, targetId, [...path, node.id]);
                    if (result) return result;
                }
            }
            return null;
        };

        const path = findPath(nodes, selectedId);
        if (path && path.length > 0) {
            setExpanded((prev) => {
                const next = new Set(prev);
                path.forEach((id) => next.add(id));
                return next;
            });
        }
    }, [selectedId, nodes]);

    return (
        <div className={cn("space-y-1", className)}>
            {nodes.map((node) => (
                <TreeNodeItem
                    key={node.id}
                    node={node}
                    depth={0}
                    expanded={expanded}
                    onToggle={handleToggle}
                    selectedId={selectedId}
                    onSelect={onSelect}
                />
            ))}
        </div>
    );
}
