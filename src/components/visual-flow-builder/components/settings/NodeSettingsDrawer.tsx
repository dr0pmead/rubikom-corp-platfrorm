import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@gravity-ui/uikit';
import { FlowNode } from '../../types';
import { NodeDefinition, resolveDefinition } from '../universal/GenericNode.definition';
import { NodeSettingsForm } from './NodeSettingsForm';
import { X } from 'lucide-react';

export interface NodeSettingsDrawerProps {
    open: boolean;
    nodeId: string | null;
    getNode: (id: string) => FlowNode | undefined;
    onClose: () => void;
    onSave: (nodeId: string, patch: any) => void;
}

export const NodeSettingsDrawer = ({
    open,
    nodeId,
    getNode,
    onClose,
    onSave
}: NodeSettingsDrawerProps) => {
    // 1. Resolve Data
    const [activeNode, setActiveNode] = useState<FlowNode | undefined>(undefined);
    const sidebarRef = useRef<HTMLDivElement>(null);

    // Header Title State
    const [headerTitle, setHeaderTitle] = useState('');

    // Click Outside Handling
    useEffect(() => {
        if (!open) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('click', handleClickOutside, true);
        return () => {
            document.removeEventListener('click', handleClickOutside, true);
        };
    }, [open, onClose]);

    // Data Sync
    useEffect(() => {
        if (open && nodeId) {
            // Check for Virtual Branch ID
            if (nodeId.includes('::branch::')) {
                const [parentId, , branchId] = nodeId.split('::');
                const parent = getNode(parentId);
                if (parent && parent.branches) {
                    const branch = parent.branches.find(b => b.id === branchId);
                    if (branch) {
                        // Create Virtual Node for Settings
                        setActiveNode({
                            id: nodeId,
                            type: 'branch-config', // Virtual Type
                            data: {
                                title: branch.label,
                                description: 'Настройка ветки условия',
                                parentId,
                                branchId,
                                // Copy generic settings if needed
                            }
                        } as any);
                        setHeaderTitle(branch.label);
                        return;
                    }
                }
            }

            // Standard Node
            const node = getNode(nodeId);
            setActiveNode(node);
            if (node) {
                setHeaderTitle(node.data.title || 'НОВЫЙ УЗЕЛ');
            }
        }
    }, [open, nodeId, getNode]);

    // Save Title on Blur
    const handleTitleBlur = () => {
        if (!nodeId || !activeNode) return;

        // Virtual Branch Save
        if (activeNode.type === 'branch-config' && headerTitle !== activeNode.data.title) {
            const { parentId, branchId } = activeNode.data;
            const parent = getNode(parentId);
            if (parent && parent.branches) {
                const newBranches = parent.branches.map(b =>
                    b.id === branchId ? { ...b, label: headerTitle } : b
                );
                onSave(parentId, { branches: newBranches });
                // Update local state to reflect change
                setActiveNode({ ...activeNode, data: { ...activeNode.data, title: headerTitle } });
            }
            return;
        }

        // Standard Node Save
        if (headerTitle !== activeNode.data.title) {
            onSave(nodeId, { title: headerTitle });
        }
    };

    useEffect(() => {
        if (!open) {
            const timer = setTimeout(() => {
                setActiveNode(undefined);
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [open]);

    const node = open && nodeId ? getNode(nodeId) : activeNode;
    const definition = node ? resolveDefinition(node) : undefined;

    return (
        <AnimatePresence>
            {open && (
                <motion.aside
                    ref={sidebarRef}
                    initial={{ x: -420, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -420, opacity: 0 }}
                    transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 30,
                        mass: 0.8
                    }}
                    className={cn(
                        "pointer-events-auto w-[400px]",
                        "absolute top-6 left-6 bottom-6 z-[100]",
                        "flex flex-col",
                        "bg-[#18181B] dark:bg-[#18181B] border border-white/5", // Flat, Dark, Subtle Border
                        "rounded-[24px]",
                        // NO SHADOWS as requested
                        "overflow-hidden"
                    )}
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    {/* Header: Ultra-Compact */}
                    <div className="flex flex-col px-4 py-3 border-b border-white/5 shrink-0 gap-1 bg-[#18181B]">
                        <div className="flex items-center justify-between gap-3">
                            <input
                                type="text"
                                value={headerTitle}
                                onChange={(e) => setHeaderTitle(e.target.value)}
                                onBlur={handleTitleBlur}
                                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                                className={cn(
                                    "bg-transparent border-none outline-none p-0 w-full",
                                    "text-zinc-100 font-bold text-[16px] leading-tight tracking-tight", // Reduced size
                                    "placeholder:text-zinc-600"
                                )}
                                placeholder="БЕЗ НАЗВАНИЯ"
                            />
                            <button
                                onClick={onClose}
                                className="group p-1.5 -mr-1.5 rounded-lg hover:bg-white/5 transition-all flex-shrink-0 text-zinc-500 hover:text-zinc-100 cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Editable Description */}
                        <input
                            type="text"
                            value={activeNode?.data?.description || ''}
                            onChange={(e) => {
                                if (nodeId) onSave(nodeId, { description: e.target.value });
                            }}
                            className={cn(
                                "bg-transparent border-none outline-none p-0 w-full",
                                "text-zinc-400 font-medium text-[13px] leading-tight",
                                "placeholder:text-zinc-700"
                            )}
                            placeholder="Добавить описание..."
                        />
                    </div>

                    {/* Content Logic */}
                    <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide p-0 bg-[#18181B] relative">
                        {node && (definition?.settings?.component || definition?.settings?.schema) ? (
                            <NodeSettingsForm
                                node={node}
                                definition={definition}
                                onSubmit={(patch) => {
                                    if (nodeId) onSave(nodeId, patch);
                                }}
                            />
                        ) : (
                            /* Empty State - Russian */
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 opacity-40">
                                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4 shrink-0">
                                    <X size={32} className="text-zinc-500" />
                                </div>
                                <span className="text-zinc-400 font-medium text-sm">
                                    Нет дополнительных настроек
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Invisible Footer - Only if checks pass */}
                    {node && (definition?.settings?.component || definition?.settings?.schema) && (
                        <div className="p-5 pt-3 shrink-0 flex items-center gap-3 bg-[#18181B]">
                            <Button
                                view="flat"
                                size="l"
                                className="w-full text-zinc-400 hover:text-zinc-100 hover:bg-white/5 cursor-pointer"
                                onClick={onClose}
                            >
                                Отмена
                            </Button>
                            <Button
                                view="action"
                                size="l"
                                className="w-full font-bold cursor-pointer"
                                onClick={() => {
                                    onClose();
                                }}
                            >
                                Применить
                            </Button>
                        </div>
                    )}
                </motion.aside>
            )}
        </AnimatePresence>
    );
};
