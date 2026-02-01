import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@gravity-ui/uikit';
import { FlowNode } from '../../types';
import { NodeDefinition } from '../../registry';
import { useNodeCatalog } from '../../store/catalog';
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
        if (open && nodeId) {
            const node = getNode(nodeId);
            setActiveNode(node);
            if (node) {
                setHeaderTitle(node.data.title || '\u0411\u0435\u0437 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f');
            }
        }
    }, [open, nodeId, getNode]);

    // Save Title on Blur
    const handleTitleBlur = () => {
        if (!nodeId || !activeNode) return;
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
    const definition = useNodeCatalog((s) => (node ? s.getDefinition(node.type) : undefined));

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
                                placeholder="\u0411\u0435\u0437 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f"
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
                                <span className="text-zinc-400 font-medium text-sm">\u041d\u0435\u0442 \u0434\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0445 \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043a</span>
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
                            >\u041e\u0442\u043c\u0435\u043d\u0430</Button>
                            <Button
                                view="action"
                                size="l"
                                className="w-full font-bold cursor-pointer"
                                onClick={() =>\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c</Button>
                        </div>
                    )}
                </motion.aside>
            )}
        </AnimatePresence>
    );
};
