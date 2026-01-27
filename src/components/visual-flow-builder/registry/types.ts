import { NodeType } from '../types';

export interface NodeRegistryItem {
    type: NodeType;
    label: string;
    description?: string;
    icon: any; // Gravity UI Icon component
    group: 'control' | 'communication' | 'data' | 'context';
    defaultData?: Record<string, any>;
}

export interface RegistryGroup {
    id: string;
    title: string;
    items: string[]; // List of node types
}
