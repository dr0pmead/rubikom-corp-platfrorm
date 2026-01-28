import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icon } from '@gravity-ui/uikit';
import { ChevronRight } from '@gravity-ui/icons';
import { NODE_LIBRARY } from '../config/node-registry';

export const ContextNodeMenu = ({
    x,
    y,
    onSelect,
    onClose
}: {
    x: number;
    y: number;
    onSelect: (type: string) => void;
    onClose: () => void;
}) => {
    const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);

    // Get active items based on hover
    const activeGroup = NODE_LIBRARY.find(g => g.id === hoveredGroupId);

    // Round coordinates to prevent sub-pixel blur
    const roundedX = Math.round(x);
    const roundedY = Math.round(y);

    return (
        <motion.div
            className="absolute z-50 flex items-start gap-1 pointer-events-auto"
            style={{ left: roundedX, top: roundedY }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseLeave={() => setHoveredGroupId(null)}
        >
            {/* MAIN GROUPS LIST */}
            <motion.div
                className="bg-[var(--color-surface)] border border-[var(--color-border)] shadow-md rounded-xl overflow-hidden py-1 w-[220px] flex flex-col"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.1 }}
            >
                {NODE_LIBRARY.map(group => (
                    <div
                        key={group.id}
                        className={`
                            px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-between
                            ${hoveredGroupId === group.id
                                ? 'bg-[var(--surface-hover)] text-[var(--color-foreground)]'
                                : 'text-[var(--color-muted-foreground)] hover:bg-[var(--surface-hover)]'}
                        `}
                        onMouseEnter={() => setHoveredGroupId(group.id)}
                    >
                        <span>{group.label}</span>
                        <Icon data={ChevronRight} size={12} className="opacity-40" />
                    </div>
                ))}
            </motion.div>

            {/* SUB-MENU (ITEMS) */}
            <AnimatePresence>
                {activeGroup && activeGroup.items.length > 0 && (
                    <motion.div
                        key={activeGroup.id}
                        className="bg-[var(--color-surface)] border border-[var(--color-border)] shadow-md rounded-xl overflow-y-auto max-h-[400px] w-[320px] py-1 absolute left-[225px] top-0"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.1 }}
                    >
                        {activeGroup.items.map(item => (
                            <div
                                key={item.id}
                                className="group px-3 py-2.5 hover:bg-[var(--surface-hover)] cursor-pointer flex items-start gap-3 transition-colors"
                                onClick={() => {
                                    onSelect(item.type);
                                    onClose();
                                }}
                            >
                                <div className="mt-0.5 p-1.5 rounded bg-[var(--color-muted)] text-[var(--flow-node-text-primary)] transition-colors">
                                    <Icon data={item.icon} size={14} />
                                </div>
                                <div className="flex-1">
                                    <div className="text-[13px] font-semibold text-[var(--color-foreground)] mb-0.5">
                                        {item.label}
                                    </div>
                                    <div className="text-[11px] text-[var(--color-muted-foreground)] leading-tight">
                                        {item.description}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
