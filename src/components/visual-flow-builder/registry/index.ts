import { COMMON_NODES } from './common';
import { HR_NODES } from './hr';
import { LOYALTY_NODES } from './loyalty';
import { RegistryGroup } from './types';

const CONTEXT_NODES: Record<string, typeof HR_NODES> = {
    'hr': HR_NODES,
    'loyalty': LOYALTY_NODES,
    'crm': {} // Stub
};

export const getAvailableNodes = (mode: string) => {
    // Return flat list of keys or items? 
    // The requirement implies getting a merged list.
    // However, the UI needs groups.
    return {
        ...COMMON_NODES,
        ...(CONTEXT_NODES[mode] || {})
    };
};

export const getRegistryGroups = (mode: string): RegistryGroup[] => {
    const commonValues = Object.entries(COMMON_NODES).map(([key, val]) => ({ key, ...val }));
    const contextValues = Object.entries(CONTEXT_NODES[mode] || {}).map(([key, val]) => ({ key, ...val }));

    // Grouping Logic
    const controlNodes = commonValues.filter(i => i.group === 'control');
    const commNodes = commonValues.filter(i => i.group === 'communication');
    const dataNodes = commonValues.filter(i => i.group === 'data');

    // Construct groups
    const groups: RegistryGroup[] = [
        {
            id: 'control',
            title: 'Управление потоком',
            items: controlNodes.map(n => n.key)
        },
        {
            id: 'communication',
            title: 'Коммуникация',
            items: commNodes.map(n => n.key)
        },
        {
            id: 'data',
            title: 'Данные и Интеграции',
            items: dataNodes.map(n => n.key)
        }
    ];

    // Add Context Group if exists
    if (contextValues.length > 0) {
        let title = 'Доменные действия';
        if (mode === 'hr') title = 'HR / Вакансии';
        if (mode === 'loyalty') title = 'Loyalty / Бонусы';

        groups.unshift({ // Add to top or specific place? User said: "Основные (General)" and "HR (Contextual)"
            // Actually user said: "Use Registry Pattern... UI: 'Основные', 'HR'"
            // Let's put context first or after general? Usually context is priority.
            // But user said: "Основные (General): Always visible. "HR / Вакансии": Title changes."
            // I'll put Context as separate group, maybe at top or bottom. 
            // Let's put it at the TOP for quick access.
            id: 'context',
            title: title,
            items: contextValues.map(n => n.key)
        });
    }

    return groups;
};

export const getNodeDefinition = (key: string, mode: string) => {
    const all = getAvailableNodes(mode);
    return all[key];
};
