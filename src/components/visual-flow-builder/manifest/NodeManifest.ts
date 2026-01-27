import { LayoutAnchor } from '../engine/LayoutEngine.types';

// --- 1. PORT CONFIGURATION (LOGIC) ---

export interface PortDefinition {
    id: string;
    side: 'top' | 'bottom' | 'left' | 'right';
    label?: string; // For debugging or UI tooltips
}

export interface NodePortsConfig {
    inputs: PortDefinition[];
    outputs: PortDefinition[];
}

// --- 2. NODE DEFINITION (THE MANIFEST ENTRY) ---

export interface NodeManifestDefinition {
    type: string;
    ports: NodePortsConfig;
    // Logic hooks can be added here later (e.g., validateConnections)
}

// --- 3. THE REGISTRY (SINGLE SOURCE OF TRUTH) ---

export const NODE_MANIFEST: Record<string, NodeManifestDefinition> = {
    'action': {
        type: 'action',
        ports: {
            inputs: [{ id: 'in', side: 'top' }],
            outputs: [{ id: 'out', side: 'bottom' }]
        }
    },
    'condition': {
        type: 'condition',
        ports: {
            inputs: [{ id: 'in', side: 'top' }],
            outputs: [
                { id: 'true', side: 'left', label: 'Yes' },
                { id: 'false', side: 'right', label: 'No' }
            ]
        }
    },
    'loop': {
        type: 'loop',
        ports: {
            inputs: [{ id: 'in', side: 'top' }],
            outputs: [
                { id: 'body', side: 'right', label: 'Loop' },
                { id: 'exit', side: 'bottom', label: 'Exit' }
            ]
        }
    },
    'start': {
        type: 'start',
        ports: {
            inputs: [], // Start has no inputs
            outputs: [{ id: 'out', side: 'bottom' }]
        }
    },
    'end': {
        type: 'end',
        ports: {
            inputs: [{ id: 'in', side: 'top' }],
            outputs: [] // End has no outputs
        }
    }
};

// --- HELPER LOOKUP ---
export const getNodePorts = (type: string): NodePortsConfig => {
    return NODE_MANIFEST[type]?.ports || { inputs: [], outputs: [] };
};
