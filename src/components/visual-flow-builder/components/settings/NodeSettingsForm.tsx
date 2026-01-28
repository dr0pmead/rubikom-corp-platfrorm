import React from 'react';
import { Button, TextInput, Select, Text, Switch } from '@gravity-ui/uikit';
import { FlowNode } from '../../types';
import { NodeDefinition } from '../../registry';

export interface NodeSettingsFormProps {
    node: FlowNode;
    definition?: NodeDefinition;
    onSubmit: (patch: any) => void;
}

export const NodeSettingsForm = ({ node, definition, onSubmit }: NodeSettingsFormProps) => {

    const handleFieldChange = (key: string, value: any) => {
        // Merge with existing data.settings or data
        const currentSettings = node.data.settings || {};
        const newSettings = { ...currentSettings, [key]: value };
        onSubmit({ settings: newSettings });
    };

    const hasCustomComponent = !!definition?.settings?.component;
    const hasSchema = !!definition?.settings?.schema;

    if (hasCustomComponent) {
        const Component = definition!.settings!.component!;
        return (
            <div className="pt-0">
                <Component
                    data={node.data}
                    onChange={(patch: any) => onSubmit(patch)}
                />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 p-4">
            {/* 1. SCHEMA FIELDS */}
            {hasSchema && definition!.settings!.schema!.fields.map(field => {
                const value = node.data.settings?.[field.key] ?? field.default;

                return (
                    <div key={field.key} className="flex flex-col gap-2">
                        <Text variant="caption-2" className="uppercase text-zinc-500 font-bold tracking-wider">
                            {field.label} {field.required && <span className="text-red-500">*</span>}
                        </Text>

                        {/* RENDER FIELD BY TYPE */}
                        {field.type === 'string' && (
                            <TextInput
                                value={value || ''}
                                placeholder={field.placeholder}
                                onChange={e => handleFieldChange(field.key, e.target.value)}
                                size="l"
                            />
                        )}

                        {field.type === 'number' && (
                            <TextInput
                                type="number"
                                value={value || ''}
                                placeholder={field.placeholder}
                                onChange={e => handleFieldChange(field.key, Number(e.target.value))}
                                size="l"
                            />
                        )}

                        {field.type === 'select' && (
                            <Select
                                value={value ? [value] : []}
                                options={
                                    Array.isArray(field.options)
                                        ? field.options.map(opt => typeof opt === 'string' ? { value: opt, content: opt } : { value: opt.value, content: opt.label })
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

            {/* 2. BRANCH EDITOR (For Conditions/Switch) */}
            {node.branches && node.branches.length > 0 && (
                <div className="flex flex-col gap-3 pt-4 border-t border-white/5">
                    <Text variant="caption-2" className="uppercase text-zinc-500 font-bold tracking-wider mb-1">
                        Ветки условия
                    </Text>

                    {node.branches.map((branch, index) => (
                        <div key={branch.id} className="flex flex-col gap-2 p-3 rounded-lg bg-zinc-800/30 border border-white/5">
                            <div className="flex items-center justify-between">
                                <Text variant="caption-1" className="text-zinc-400">
                                    Ветка {index + 1}
                                </Text>
                            </div>
                            <TextInput
                                value={branch.label}
                                onChange={(e) => {
                                    const newBranches = [...node.branches!];
                                    newBranches[index] = { ...branch, label: e.target.value };
                                    onSubmit({ branches: newBranches });
                                }}
                                placeholder="Название ветки"
                                size="l"
                            />
                            {/* Potential Future Logic: Value/Condition Expression */}
                        </div>
                    ))}

                    {/* Add Branch Handling via Store (button logic exists in Canvas but maybe useful here?) 
                        Usually canvas flow handles structural changes. Here we edit properties. 
                    */}
                </div>
            )}
        </div>
    );
};
