import { NodeRegistry } from './NodeEditor.types';

// This acts as the bridge between "Our known types" and "Generic Editor"
export const FlowRegistry: NodeRegistry = {
    'start': {
        kind: 'start',
        label: 'Start',
        ports: [{ id: 'out', type: 'output' }]
    },
    'end': {
        kind: 'end',
        label: 'End',
        ports: [{ id: 'in', type: 'input' }]
    },
    'action': {
        kind: 'action',
        label: 'Action',
        ports: [
            { id: 'in', type: 'input' },
            { id: 'next', type: 'output' }
        ]
    },
    'condition': {
        kind: 'condition',
        label: 'Condition',
        ports: [
            { id: 'in', type: 'input' },
            { id: 'next', type: 'output' } // Branches handled dynamically?
        ]
    },
    'loop': {
        kind: 'loop',
        label: 'Loop',
        ports: [
            { id: 'in', type: 'input' },
            { id: 'next', type: 'output' }
        ]
    }
};
