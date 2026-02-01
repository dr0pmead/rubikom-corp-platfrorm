import { create } from 'zustand';
import { NodeDefinition } from '../registry';
import { registry } from '../registry';

// --- STORE TYPES ---
export interface NodeCatalogState {
    definitions: Record<string, NodeDefinition>;
    groups: Record<string, string[]>; // groupId -> [nodeType, nodeType]

    // Actions
    registerNode: (def: NodeDefinition) => void;
    registerNodes: (defs: NodeDefinition[]) => void;
    setCatalog: (defs: NodeDefinition[]) => void;
    getDefinition: (type: string) => NodeDefinition | undefined;
    getGroups: () => { id: string; title: string; items: string[] }[];
}

export const useNodeCatalog = create<NodeCatalogState>((set, get) => ({
    definitions: {},
    groups: {},

    registerNode: (def) => {
        // Sync with Registry singleton (legacy compat)
        registry.register(def);

        set((state) => {
            const groupKey = def.group || 'misc';
            const existingGroup = state.groups[groupKey] || [];

            return {
                definitions: { ...state.definitions, [def.type]: def },
                groups: {
                    ...state.groups,
                    [groupKey]: [...existingGroup, def.type]
                }
            };
        });
    },

    registerNodes: (defs) => {
        defs.forEach(d => registry.register(d));

        set((state) => {
            const nextDefs = { ...state.definitions };
            const nextGroups = { ...state.groups };

            defs.forEach(def => {
                nextDefs[def.type] = def;
                const g = def.group || 'misc';
                if (!nextGroups[g]) nextGroups[g] = [];
                nextGroups[g].push(def.type);
            });

            return { definitions: nextDefs, groups: nextGroups };
        });
    },

    setCatalog: (defs) => {
        defs.forEach(d => registry.register(d));

        const nextDefs: Record<string, NodeDefinition> = {};
        const nextGroups: Record<string, string[]> = {};

        defs.forEach(def => {
            nextDefs[def.type] = def;
            const g = def.group || 'misc';
            if (!nextGroups[g]) nextGroups[g] = [];
            nextGroups[g].push(def.type);
        });

        set({ definitions: nextDefs, groups: nextGroups });
    },

    getDefinition: (type) => get().definitions[type],

    getGroups: () => {
        const { groups } = get();
        // Priority Order
        const ORDER = ['logic', 'action', 'trigger', 'utility'];

        return Object.entries(groups).map(([id, items]) => ({
            id,
            title: id.charAt(0).toUpperCase() + id.slice(1), // Basic title case
            items
        })).sort((a, b) => {
            const idxA = ORDER.indexOf(a.id);
            const idxB = ORDER.indexOf(b.id);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.title.localeCompare(b.title);
        });
    }
}));

// Initialize from Registry Defaults
setTimeout(() => {
    useNodeCatalog.getState().registerNodes(registry.getAll());
}, 0);
