import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button, TextInput, Select, Text, Switch } from '@gravity-ui/uikit';
import { FlowNode } from '../../types';
import { NodeDefinition, SettingsSchema } from '../../registry';
import { useNodeCatalog } from '../../store/catalog';
import { NodeSettingsForm } from './NodeSettingsForm';
import { X } from 'lucide-react';
import { getMetaListByKey, listMetaEntityTypes, listMetaFields, listMetaListItems } from '@/lib/meta/api';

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
    const [branchLabel, setBranchLabel] = useState('');

    // Click Outside Handling
    useEffect(() => {
        if (open && nodeId) {
            const isBranch = nodeId.includes('::branch::');
            const parentId = isBranch ? nodeId.split('::branch::')[0] : nodeId;
            const branchId = isBranch ? nodeId.split('::branch::')[1] : null;
            const node = getNode(parentId);
            setActiveNode(node);
            if (node && !isBranch) {
                setHeaderTitle(node.data.title || '\u0411\u0435\u0437 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f');
            }
            if (node && isBranch && branchId) {
                const branch = node.branches?.find((b) => b.id === branchId);
                setBranchLabel(branch?.label || '\u0412\u0435\u0442\u043a\u0430');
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

    const handleBranchLabelBlur = (branchId: string) => {
        if (!activeNode) return;
        const nextBranches = (activeNode.branches || []).map((branch) =>
            branch.id === branchId ? { ...branch, label: branchLabel } : branch
        );
        onSave(activeNode.id, { branches: nextBranches });
    };

    useEffect(() => {
        if (!open) {
            const timer = setTimeout(() => {
                setActiveNode(undefined);
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [open]);

    const isBranchTarget = !!(nodeId && nodeId.includes('::branch::'));
    const parentId = isBranchTarget ? nodeId!.split('::branch::')[0] : nodeId;
    const branchId = isBranchTarget ? nodeId!.split('::branch::')[1] : null;
    const node = open && parentId ? getNode(parentId) : activeNode;
    const definition = useNodeCatalog((s) => (node ? s.getDefinition(node.type) : undefined));
    const branch = isBranchTarget && branchId ? node?.branches?.find((b) => b.id === branchId) : undefined;
    const [resolvedDefinition, setResolvedDefinition] = useState<NodeDefinition | undefined>(definition);
    const optionsCacheRef = useRef<Map<string, { label: string; value: string | number }[]>>(new Map());

    useEffect(() => {
        let cancelled = false;

        const resolveSchemaOptions = async (schema?: SettingsSchema) => {
            if (!schema || !schema.fields?.length) return schema;
            const resolvedFields = await Promise.all(schema.fields.map(async (field) => {
                if (field.type !== 'select' || !field.optionsSource) return field;

                const cacheKey = JSON.stringify({
                    key: field.key,
                    source: field.optionsSource
                });
                if (optionsCacheRef.current.has(cacheKey)) {
                    return { ...field, options: optionsCacheRef.current.get(cacheKey) };
                }

                let options: { label: string; value: string | number }[] = [];
                try {
                    if (field.optionsSource.type === 'meta_list_items' && field.optionsSource.listKey) {
                        const list = await getMetaListByKey(field.optionsSource.listKey);
                        if (list?.id) {
                            const items = await listMetaListItems(list.id);
                            options = items
                                .filter((item) => item.isActive)
                                .map((item) => ({
                                    label: item.title ?? item.code,
                                    value: item.code
                                }));
                        }
                    }

                    if (field.optionsSource.type === 'meta_fields') {
                        const typeKeys = field.optionsSource.entityTypeKeys?.length
                            ? field.optionsSource.entityTypeKeys
                            : field.optionsSource.entityTypeKey
                                ? [field.optionsSource.entityTypeKey]
                                : [];

                        if (typeKeys.length > 0) {
                            const entityTypes = await listMetaEntityTypes();
                            const targetTypes = entityTypes.filter((item) => typeKeys.includes(item.key));
                            const fieldLists = await Promise.all(
                                targetTypes.map(async (type) => ({
                                    type,
                                    fields: await listMetaFields(type.id)
                                }))
                            );

                            options = fieldLists.flatMap(({ type, fields }) =>
                                fields
                                    .filter((f) => f.isActive)
                                    .map((f) => ({
                                        label: `${type.title}: ${f.title}`,
                                        value: `${type.key}.${f.key}`
                                    }))
                            );
                        }
                    }
                } catch {
                    options = [];
                }

                optionsCacheRef.current.set(cacheKey, options);
                return { ...field, options };
            }));

            return { ...schema, fields: resolvedFields };
        };

        const resolveDefinition = async () => {
            if (!definition) {
                if (!cancelled) setResolvedDefinition(undefined);
                return;
            }

            const resolvedSettings = await resolveSchemaOptions(definition.settings?.schema);
            const resolvedBranch = await resolveSchemaOptions(definition.branchSettings?.schema);

            if (!cancelled) {
                setResolvedDefinition({
                    ...definition,
                    settings: definition.settings ? { ...definition.settings, schema: resolvedSettings } : undefined,
                    branchSettings: definition.branchSettings ? { ...definition.branchSettings, schema: resolvedBranch } : undefined
                });
            }
        };

        void resolveDefinition();

        return () => {
            cancelled = true;
        };
    }, [definition]);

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
                            {isBranchTarget && branchId ? (
                                <input
                                    type="text"
                                    value={branchLabel}
                                    onChange={(e) => setBranchLabel(e.target.value)}
                                    onBlur={() => handleBranchLabelBlur(branchId)}
                                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                                    className={cn(
                                        "bg-transparent border-none outline-none p-0 w-full",
                                        "text-zinc-100 font-bold text-[16px] leading-tight tracking-tight",
                                        "placeholder:text-zinc-600"
                                    )}
                                    placeholder="\u0412\u0435\u0442\u043a\u0430"
                                />
                            ) : (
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
                            )}
                            <button
                                onClick={onClose}
                                className="group p-1.5 -mr-1.5 rounded-lg hover:bg-white/5 transition-all flex-shrink-0 text-zinc-500 hover:text-zinc-100 cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Editable Description */}
                        {!isBranchTarget && (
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
                                placeholder="\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043e\u043f\u0438\u0441\u0430\u043d\u0438\u0435..."
                            />
                        )}
                    </div>

                    {/* Content Logic */}
                    <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide p-0 bg-[#18181B] relative">
                        {node && isBranchTarget && branchId && (resolvedDefinition?.branchSettings?.component || resolvedDefinition?.branchSettings?.schema) ? (
                            <BranchSettingsForm
                                branchId={branchId}
                                branch={branch}
                                schema={resolvedDefinition?.branchSettings?.schema}
                                onSubmit={(patch) => {
                                    if (!node) return;
                                    const nextBranches = (node.branches || []).map((b) =>
                                        b.id === branchId ? { ...b, data: { ...(b.data || {}), ...patch } } : b
                                    );
                                    onSave(node.id, { branches: nextBranches });
                                }}
                            />
                        ) : node && !isBranchTarget && (resolvedDefinition?.settings?.component || resolvedDefinition?.settings?.schema) ? (
                            <NodeSettingsForm
                                node={node}
                                definition={resolvedDefinition}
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
                    {node && !isBranchTarget && (resolvedDefinition?.settings?.component || resolvedDefinition?.settings?.schema) && (
                        <div className="p-5 pt-3 shrink-0 flex items-center gap-3 bg-[#18181B]">
                            <Button
                                view="flat"
                                size="l"
                                className="w-full text-zinc-400 hover:text-zinc-100 hover:bg-white/5 cursor-pointer"
                                onClick={onClose}
                            >
                                \u041e\u0442\u043c\u0435\u043d\u0430
                            </Button>
                            <Button
                                view="action"
                                size="l"
                                className="w-full font-bold cursor-pointer"
                                onClick={() => {
                                    onClose();
                                }}
                            >
                                \u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c
                            </Button>
                        </div>
                    )}
                </motion.aside>
            )}
        </AnimatePresence>
    );
};

interface BranchSettingsFormProps {
    branchId: string;
    branch?: { data?: Record<string, any> };
    schema?: SettingsSchema;
    onSubmit: (patch: Record<string, any>) => void;
}

const BranchSettingsForm = ({ branch, schema, onSubmit }: BranchSettingsFormProps) => {
    if (!schema?.fields?.length) {
        return null;
    }

    const toTextValue = (value: unknown) => {
        if (value === null || value === undefined) return '';
        if (typeof value === 'string') return value;
        if (typeof value === 'number' || typeof value === 'boolean') return String(value);
        return '';
    };

    const toNumberValue = (value: unknown): string => {
        if (typeof value === 'number' && Number.isFinite(value)) return String(value);
        if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) {
            return value;
        }
        return '';
    };

    const handleFieldChange = (key: string, value: any) => {
        onSubmit({ [key]: value });
    };

    return (
        <div className="flex flex-col gap-6 p-4">
            {schema.fields.map((field) => {
                const value = branch?.data?.[field.key] ?? field.default;

                return (
                    <div key={field.key} className="flex flex-col gap-2">
                        <Text variant="caption-2" className="uppercase text-zinc-500 font-bold tracking-wider">
                            {field.label} {field.required && <span className="text-red-500">*</span>}
                        </Text>

                        {field.type === 'string' && (
                            <TextInput
                                value={toTextValue(value)}
                                placeholder={field.placeholder}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                size="l"
                            />
                        )}

                        {field.type === 'number' && (
                            <TextInput
                                type="number"
                                value={toNumberValue(value)}
                                placeholder={field.placeholder}
                                onChange={(e) => handleFieldChange(field.key, Number(e.target.value))}
                                size="l"
                            />
                        )}

                        {field.type === 'select' && (
                            <Select
                                value={value ? [value] : []}
                                options={
                                    Array.isArray(field.options)
                                        ? field.options.map((opt) =>
                                            typeof opt === 'string'
                                                ? { value: opt, content: opt }
                                                : { value: String(opt.value), content: opt.label ?? String(opt.value) }
                                        )
                                        : []
                                }
                                onUpdate={(vals) => handleFieldChange(field.key, vals[0])}
                                width="max"
                                size="l"
                            />
                        )}

                        {field.type === 'boolean' && (
                            <div className="flex items-center justify-between bg-zinc-800/50 p-3 rounded-lg border border-white/5">
                                <span className="text-sm text-zinc-300">{field.description || field.label}</span>
                                <Switch
                                    checked={!!value}
                                    onUpdate={(val) => handleFieldChange(field.key, val)}
                                />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};
