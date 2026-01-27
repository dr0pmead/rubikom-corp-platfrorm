import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Text, TextInput, Select } from '@gravity-ui/uikit';
import { Xmark } from '@gravity-ui/icons';
import type { FlowNode } from '../types';

interface SettingsDrawerProps {
    isOpen: boolean;
    node: FlowNode | null;
    onClose: () => void;
    onUpdate: (id: string, data: any) => void;
}

export const SettingsDrawer = ({ isOpen, node, onClose, onUpdate }: SettingsDrawerProps) => {
    // If no node, we don't render content but we still might need AnimatePresence to work, 
    // but the logic below checks isOpen && node.

    return (
        <AnimatePresence>
            {isOpen && node && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.3 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black z-40"
                    />

                    {/* Drawer Panel (Left Side) */}
                    <motion.div
                        initial={{ x: '-100%' }} // Slide from Left
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className="fixed top-0 left-0 bottom-0 w-[400px] bg-white dark:bg-[#18181b] shadow-2xl z-50 border-r border-zinc-200 dark:border-zinc-800 flex flex-col"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/50 backdrop-blur">
                            <div>
                                <Text variant="subheader-2">Settings</Text>
                                <div className="text-xs text-zinc-400 mt-1">ID: {node.id}</div>
                            </div>
                            <Button view="flat" size="l" onClick={onClose}>
                                <Xmark />
                            </Button>
                        </div>

                        {/* Content Form (Dynamic based on Node Type) */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">

                            {/* Common Field: Title */}
                            <div className="space-y-2">
                                <Text color="secondary">Node Title</Text>
                                <TextInput
                                    size="l"
                                    value={node.data.title}
                                    onChange={(e) => onUpdate(node.id, { title: e.target.value })}
                                />
                            </div>

                            {/* Common Field: Description */}
                            <div className="space-y-2">
                                <Text color="secondary">Description</Text>
                                <TextInput
                                    size="l"
                                    value={node.data.description || ''}
                                    onChange={(e) => onUpdate(node.id, { description: e.target.value })}
                                />
                            </div>

                            {/* Specific Fields Logic */}
                            {node.type === 'condition' && (
                                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
                                    <Text variant="body-2" className="text-blue-600 dark:text-blue-400">
                                        Condition Settings Placeholder: Rules Engine Config
                                    </Text>
                                </div>
                            )}

                            {/* Loop Settings */}
                            {node.type === 'loop' && (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Text color="secondary">Loop Mode</Text>
                                        <Select
                                            size="l"
                                            value={[node.data.loopType || 'while']}
                                            onUpdate={(vals) => onUpdate(node.id, { loopType: vals[0] })}
                                            options={[
                                                { value: 'while', content: 'While (Condition)' },
                                                { value: 'iterator', content: 'Iterator (List)' }
                                            ]}
                                        />
                                    </div>

                                    {node.data.loopType === 'iterator' && (
                                        <div className="p-4 rounded-xl bg-violet-50 dark:bg-violet-900/20 border border-violet-100 dark:border-violet-800 space-y-2">
                                            <Text variant="caption-2" color="secondary" className="uppercase tracking-wider">Iterator Config</Text>
                                            <div className="space-y-2">
                                                <Text color="secondary">Source List Variable</Text>
                                                <TextInput
                                                    placeholder="e.g. Candidates"
                                                    value={node.data.loopSource || ''}
                                                    onChange={(e) => onUpdate(node.id, { loopSource: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {(node.data.loopType === 'while' || !node.data.loopType) && (
                                        <div className="p-4 rounded-xl bg-violet-50 dark:bg-violet-900/20 border border-violet-100 dark:border-violet-800 space-y-3">
                                            <Text variant="caption-2" color="secondary" className="uppercase tracking-wider">While Condition</Text>
                                            <div className="grid grid-cols-3 gap-2">
                                                <div className="col-span-1">
                                                    <TextInput
                                                        placeholder="Var"
                                                        value={node.data.conditionVar || ''}
                                                        onChange={(e) => onUpdate(node.id, { conditionVar: e.target.value })}
                                                    />
                                                </div>
                                                <div className="col-span-1">
                                                    <Select
                                                        value={[node.data.conditionOp || 'eq']}
                                                        onUpdate={(vals) => onUpdate(node.id, { conditionOp: vals[0] })}
                                                        options={[
                                                            { value: 'eq', content: '==' },
                                                            { value: 'neq', content: '!=' },
                                                            { value: 'gt', content: '>' },
                                                            { value: 'lt', content: '<' }
                                                        ]}
                                                    />
                                                </div>
                                                <div className="col-span-1">
                                                    <TextInput
                                                        placeholder="Val"
                                                        value={node.data.conditionVal || ''}
                                                        onChange={(e) => onUpdate(node.id, { conditionVal: e.target.value })}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Actions / Integrations */}
                            {node.type === 'action' && (
                                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800">
                                    <Text variant="caption-2" color="secondary" className="uppercase tracking-wider mb-2">Parameters</Text>
                                    <div className="text-sm text-zinc-500">No parameters configured for this action.</div>
                                </div>
                            )}

                        </div>

                        {/* Footer */}
                        <div className="p-6 border-t border-zinc-100 dark:border-zinc-800">
                            <Button view="action" size="l" width="max" onClick={onClose}>
                                Save Changes
                            </Button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};
