export interface NodeDefinition {
    type: string;
    // Visuals
    icon: any; // Icon component
    color: string; // Text/Icon color (e.g. #10B981)
    bgColor: string; // Icon background (e.g. rgba(16, 185, 129, 0.1))

    // Logic / Interaction Flags
    canDrag?: boolean; // Defaults to true
    hasSettings?: boolean; // Defaults to true

    // Content Overrides (functions for dynamic data)
    getTitle?: (data: any) => string;
    getDescription?: (data: any) => string;

    // Custom Settings
    settingsComponent?: React.ComponentType<any>;
}

// Registry
import { Gear, Play, CirclePlus, Diamond, ArrowRotateRight, LayoutList } from '@gravity-ui/icons';

export const DEFAULT_DEFINITIONS: Record<string, NodeDefinition> = {
    'start': {
        type: 'start',
        icon: Play,
        color: '#10B981',
        bgColor: 'rgba(16, 185, 129, 0.1)',
        canDrag: false,
        hasSettings: false,
        getTitle: () => 'Start'
    },
    'end': {
        type: 'end',
        icon: Gear,
        color: '#F43F5E',
        bgColor: 'rgba(244, 63, 94, 0.1)',
        canDrag: false,
        hasSettings: false,
        getTitle: () => 'End'
    },
    'action': {
        type: 'action',
        icon: CirclePlus,
        color: 'var(--flow-node-text-secondary)',
        bgColor: 'var(--surface-muted)',
    },
    'condition': {
        type: 'condition',
        icon: Diamond,
        color: '#3B82F6',
        bgColor: 'rgba(59, 130, 246, 0.1)',
    },
    'loop': {
        type: 'loop',
        icon: ArrowRotateRight,
        color: 'var(--flow-node-text-secondary)',
        bgColor: 'var(--surface-muted)',
    },
    'group': {
        type: 'group',
        icon: LayoutList,
        color: 'var(--flow-node-text-secondary)',
        bgColor: 'var(--surface-muted)',
    }
};

export const resolveDefinition = (node: { type: string; data?: any }, definition?: any, definitions?: Record<string, NodeDefinition>) => {
    // 1. Check custom overrides
    if (definition) return definition;
    // 2. Check provided dictionary
    if (definitions && definitions[node.type]) return definitions[node.type];
    // 3. Fallback to default
    return DEFAULT_DEFINITIONS[node.type] || DEFAULT_DEFINITIONS['action'];
};
