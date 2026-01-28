import { registry, NodeDefinition } from '../../registry';
import { Gear, Play, CirclePlus, Diamond, ArrowRotateRight, LayoutList } from '@gravity-ui/icons';

// Register Defaults
const DEFAULTS: NodeDefinition[] = [
    {
        type: 'start',
        group: 'logic',
        icon: Play,
        color: '#10B981',
        bgColor: 'rgba(16, 185, 129, 0.1)',
        canDrag: false,
        hasSettings: false,
        getTitle: () => 'Start'
    },
    {
        type: 'end',
        group: 'logic',
        icon: Gear,
        color: '#F43F5E',
        bgColor: 'rgba(244, 63, 94, 0.1)',
        canDrag: false,
        hasSettings: true, // Typically End doesn't have settings, user logic might vary
        getTitle: () => 'End'
    },
    {
        type: 'action',
        group: 'action',
        title: 'Action',
        icon: CirclePlus,
        color: 'var(--flow-node-text-secondary)',
        bgColor: 'var(--surface-muted)',
    },
    {
        type: 'condition',
        group: 'logic',
        title: 'Condition',
        icon: Diamond,
        color: '#3B82F6',
        bgColor: 'rgba(59, 130, 246, 0.1)',
        hasSettings: false,
        canAddBranch: true,
        canCollapse: true,
    },
    {
        type: 'loop',
        group: 'logic',
        title: 'Loop',
        icon: ArrowRotateRight,
        color: 'var(--flow-node-text-secondary)',
        bgColor: 'var(--surface-muted)',
        canCollapse: true,
    },
    {
        type: 'group',
        group: 'utility',
        title: 'Group',
        icon: LayoutList,
        color: 'var(--flow-node-text-secondary)',
        bgColor: 'var(--surface-muted)',
        bgColor: 'var(--surface-muted)',
    },
    // Internal: Condition Value Badge (Needs definition for fallback, though effectively handled by parent)
    {
        type: 'condition-value',
        group: 'logic',
        title: 'Branch Value',
        icon: Diamond,
        color: '#3B82F6',
        bgColor: 'var(--surface-muted)',
    },
    // Virtual: Branch Configuration (Opened via settings)
    {
        type: 'branch-config',
        group: 'logic',
        title: 'Настройка ветки',
        icon: Diamond, // Or GitFork?
        color: '#F59E0B',
        bgColor: 'var(--surface-muted)',
        hasSettings: true,
        settings: {
            schema: {
                fields: [
                    // We can add specific branch settings here later (e.g. valid values)
                    // Title is handled by header. 
                    { key: 'description', type: 'string', label: 'Примечание', placeholder: 'Описание логики ветки...' }
                ]
            }
        }
    }
];

// Initialize Registry
DEFAULTS.forEach(def => registry.register(def));

// Export for consumption
export type { NodeDefinition };

export const resolveDefinition = (node: { type: string; data?: any }): NodeDefinition => {
    // 1. Check Registry
    const def = registry.get(node.type);
    if (def) return def;

    // 2. Fallback
    return registry.get('action')!;
};

// Re-export constants for legacy support if needed (though we prefer registry.get)
export const DEFAULT_DEFINITIONS = DEFAULTS.reduce((acc, def) => {
    acc[def.type] = def;
    return acc;
}, {} as Record<string, NodeDefinition>);
