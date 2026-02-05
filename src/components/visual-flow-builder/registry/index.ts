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
    optionsSource?: {
        type: 'meta_list_items' | 'meta_fields';
        listKey?: string;
        entityTypeKey?: string;
        entityTypeKeys?: string[];
    };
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
    branchSettings?: {
        schema?: SettingsSchema;
        component?: React.ComponentType<any>;
    };

    // Flow behavior (meta-driven)
    flow?: {
        branches?: { id: string; label: string }[];
        allowNext?: boolean;
        allowBody?: boolean;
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

    const groups = [
        { id: 'trigger', title: 'Triggers' },
        { id: 'logic', title: 'Logic' },
        { id: 'action', title: 'Actions' },
        { id: 'utility', title: 'Utility' },
        { id: 'misc', title: 'Other' }
    ].map((group) => ({
        ...group,
        items: all.filter(n => n.group === group.id).map(n => n.type)
    }));

    return groups.filter(g => g.items.length > 0);
};

export const getNodeDefinition = (type: string, mode?: string) => {
    return registry.get(type);
};

export const registry = new NodeRegistry();
