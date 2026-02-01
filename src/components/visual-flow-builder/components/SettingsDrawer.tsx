import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Text, TextInput, Select } from '@gravity-ui/uikit';
import { Xmark } from '@gravity-ui/icons';
import type { FlowNode } from '../types';
import { useNodeCatalog } from '../store/catalog';
import type { SchemaField } from '../registry';

interface SettingsDrawerProps {
    isOpen: boolean;
    node: FlowNode | null;
    onClose: () => void;
    onUpdate: (id: string, data: any) => void;
}

export const SettingsDrawer = ({ isOpen, node, onClose, onUpdate }: SettingsDrawerProps) => {
    const definition = useNodeCatalog((s) => (node ? s.getDefinition(node.type) : undefined));
    const schema = definition?.settings?.schema;

    const normalizeValue = (field: SchemaField, raw: string) => {
        if (field.type === 'number') {
            const next = Number(raw);
            return Number.isFinite(next) ? next : raw;
        }
        return raw;
    };

    const renderField = (field: SchemaField) => {
        const currentValue = node?.data?.[field.key];
        const label = field.label || field.key;
        const placeholder = field.placeholder;
        const displayValue = currentValue ?? '';

        if (field.type === 'boolean') {
            return (
                <Select
                    size="l"
                    value={[String(Boolean(currentValue))]}
                    onUpdate={(vals) => onUpdate(node!.id, { [field.key]: vals[0] === 'true' })}
                    options={[
                        { value: 'true', content: "\u0414\u0430" },
                        { value: 'false', content: "\u041d\u0435\u0442" },
                    ]}
                />
            );
        }

        if (field.type === 'select' && field.options) {
            const options = (Array.isArray(field.options) ? field.options : []).map((option) =>
                typeof option === 'string' ? { value: option, content: option } : option
            );

            return (
                <Select
                    size="l"
                    value={currentValue ? [String(currentValue)] : []}
                    onUpdate={(vals) => onUpdate(node!.id, { [field.key]: vals[0] })}
                    options={options}
                    placeholder={field.placeholder}
                />
            );
        }

        return (
            <TextInput
                size="l"
                value={displayValue}
                placeholder={placeholder}
                onChange={(e) => onUpdate(node!.id, { [field.key]: normalizeValue(field, e.target.value) })}
            />
        );
    };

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
                                <Text variant="subheader-2">\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438</Text>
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
                                <Text color="secondary">\u041d\u0430\u0437\u0432\u0430\u043d\u0438\u0435 \u043d\u043e\u0434\u044b</Text>
                                <TextInput
                                    size="l"
                                    value={node.data.title}
                                    onChange={(e) => onUpdate(node.id, { title: e.target.value })}
                                />
                            </div>

{/* Common Field: Title */}
                            <div className="space-y-2">
                                <Text color="secondary">\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043d\u043e\u0434\u044b</Text>
                                <TextInput
                                    size="l"
                                    value={node.data.description || ''}
                                    onChange={(e) => onUpdate(node.id, { description: e.target.value })}
                                />
                            </div>

                            {/* Specific Fields Logic */}

{/* Schema-driven Settings */}

{schema?.fields?.length ? (
                                <div className="space-y-4">
                                    {schema.fields.map((field) => (
                                        <div key={field.key} className="space-y-2">
                                            <Text color="secondary">
                                                {field.label || field.key}
                                            </Text>
                                            {renderField(field)}
                                        </div>
                                    ))}
                                </div>
                            ) : null}

</div>

                        {/* Footer */}
                        <div className="p-6 border-t border-zinc-100 dark:border-zinc-800">
                            <Button view="action" size="l" width="max" onClick={onClose}>
                                \u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c
                            </Button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};