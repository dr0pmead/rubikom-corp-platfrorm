import React from 'react';
import { Button, TextInput, TextArea } from '@gravity-ui/uikit';
import { FlowNode } from '../../types';
import { NodeDefinition } from './GenericNode.definition';

export interface NodeSettingsFormProps {
    node: FlowNode;
    definition?: NodeDefinition;
    onSubmit: (patch: any) => void;
}

export const NodeSettingsForm = ({ node, definition, onSubmit }: NodeSettingsFormProps) => {
    // Local state for form fields
    const [title, setTitle] = React.useState(node.data.title || '');
    const [description, setDescription] = React.useState(node.data.description || '');

    // Sync when node changes
    React.useEffect(() => {
        setTitle(node.data.title || '');
        setDescription(node.data.description || '');
    }, [node.id, node.data.title, node.data.description]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit({
            title,
            description
        });
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Standard fields moved to Drawer Header */}

            {/* Fallback Fields (Always shown unless definition says otherwise?) */}
            {/* For now, we always show Title/Description as base metadata */}

            {/* Custom Settings from Definition */}
            {definition?.settingsComponent && (
                <div className="pt-0">
                    <definition.settingsComponent
                        data={node.data}
                        onChange={(patch: any) => onSubmit(patch)}
                    />
                </div>
            )}
        </form>
    );
};
