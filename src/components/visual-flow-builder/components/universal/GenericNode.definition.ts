import { registry, NodeDefinition } from '../../registry';
import { Gear, Play, CirclePlus, Diamond } from '@gravity-ui/icons';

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
        getTitle: () => '\u041d\u0430\u0447\u0430\u043b\u043e'
    },
    {
        type: 'end',
        group: 'logic',
        icon: Gear,
        color: '#F43F5E',
        bgColor: 'rgba(244, 63, 94, 0.1)',
        canDrag: false,
        hasSettings: true,
        getTitle: () => '\u041a\u043e\u043d\u0435\u0446'
    },
    {
        type: 'action',
        group: 'action',
        title: '\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u0435',
        icon: CirclePlus,
        color: 'var(--flow-node-text-secondary)',
        bgColor: 'var(--surface-muted)',
    },
    {
        type: 'condition-value',
        group: 'logic',
        title: '\u0417\u043d\u0430\u0447\u0435\u043d\u0438\u0435 \u0443\u0441\u043b\u043e\u0432\u0438\u044f',
        icon: Diamond,
        color: '#3B82F6',
        bgColor: 'var(--surface-muted)',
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
