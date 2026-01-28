import React from 'react';

// --- VISUALS ---
export interface IconData {
    component: React.ComponentType<any>;
    color?: string;
    bgColor?: string;
}

// --- SETTINGS SCHEMA ---
export type FieldType = 'string' | 'number' | 'boolean' | 'select' | 'color';

export interface SchemaField {
    key: string;
    type: FieldType;
    label: string;
    required?: boolean;
    default?: any;
    options?: { label: string; value: string | number }[] | string[]; // For 'select'
    placeholder?: string;
    description?: string;
}

export interface SettingsSchema {
    fields: SchemaField[];
}

// --- NODE DEFINITION ---
export interface NodeDefinition {
    type: string;

    // Display Attributes
    title?: string;      // Default title if not dynamic
    description?: string; // Default description
    group?: string;      // "logic", "action", "crm", etc.

    // Metadata (Display)
    icon: any; // Gravity Icon or React Component
    color: string;
    bgColor: string;

    // UI Behavior
    canDrag?: boolean;
    hasSettings?: boolean;
    canAddBranch?: boolean;
    canCollapse?: boolean;

    // Content Overrides (Dynamic Text)
    getTitle?: (data: any) => string;
    getDescription?: (data: any) => string;

    // Settings System
    settings?: {
        schema?: SettingsSchema;              // Declarative (Preferred)
        component?: React.ComponentType<any>; // Custom (Advanced)
    };

    // Server/Executor Logic (Opaque to Frontend)
    executor?: {
        kind: 'action' | 'condition' | 'loop' | 'trigger';
        handler?: string;
    };
}

// --- REGISTRY ---
class NodeRegistry {
    private definitions: Record<string, NodeDefinition> = {};

    register(definition: NodeDefinition) {
        this.definitions[definition.type] = definition;
    }

    get(type: string): NodeDefinition | undefined {
        return this.definitions[type];
    }

    getAll(): NodeDefinition[] {
        return Object.values(this.definitions);
    }
}

// --- HELPER: GROUPING FOR SIDEBAR ---
export const getRegistryGroups = (mode: string = 'standard') => {
    const all = registry.getAll();

    // Simple categorization strategy
    const groups = [
        {
            id: 'logic',
            title: 'Logic & Flow',
            // Return TYPES (strings), not objects, because Sidebar maps them to getNodeDefinition
            items: all.filter(n => ['start', 'end', 'condition', 'loop'].includes(n.type)).map(n => n.type)
        },
        {
            id: 'actions',
            title: 'Actions',
            items: all.filter(n => n.type === 'action' || (!['start', 'end', 'condition', 'loop', 'group'].includes(n.type) && n.type !== 'trigger')).map(n => n.type)
        }
    ];

    return groups.filter(g => g.items.length > 0);
};

export const getNodeDefinition = (type: string, mode?: string) => {
    return registry.get(type);
};

export const registry = new NodeRegistry();
