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
        onSubmit({ data: { [key]: value } });
    };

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
                const value = node.data?.[field.key] ?? field.default;

                return (
                    <div key={field.key} className="flex flex-col gap-2">
                        <Text variant="caption-2" className="uppercase text-zinc-500 font-bold tracking-wider">
                            {field.label} {field.required && <span className="text-red-500">*</span>}
                        </Text>

                        {/* RENDER FIELD BY TYPE */}
                        {field.type === 'string' && (
                            <TextInput
                                value={toTextValue(value)}
                                placeholder={field.placeholder}
                                onChange={e => handleFieldChange(field.key, e.target.value)}
                                size="l"
                            />
                        )}

                        {field.type === 'number' && (
                            <TextInput
                                type="number"
                                value={toNumberValue(value)}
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
                                        ? field.options.map(opt =>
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
