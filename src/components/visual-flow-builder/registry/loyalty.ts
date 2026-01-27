import { ArrowUpFromSquare, LayoutList, Plus } from '@gravity-ui/icons';
import { NodeRegistryItem } from './types';

export const LOYALTY_NODES: Record<string, NodeRegistryItem> = {
    'add_bonus': {
        type: 'action',
        label: 'Начислить баллы',
        icon: Plus,
        group: 'context',
        defaultData: {
            title: 'Начислить баллы',
            actionType: 'add_bonus',
            description: 'Бонусная транзакция'
        }
    },
    'check_balance': {
        type: 'action', // Or condition/query
        label: 'Проверить баланс',
        icon: LayoutList,
        group: 'context',
        defaultData: {
            title: 'Проверить баланс',
            actionType: 'check_balance'
        }
    },
    'issue_coupon': {
        type: 'action',
        label: 'Выдать купон',
        icon: LayoutList,
        group: 'context',
        defaultData: {
            title: 'Выдать купон',
            actionType: 'issue_coupon'
        }
    },
    'tier_upgrade': {
        type: 'action',
        label: 'Повысить уровень',
        icon: ArrowUpFromSquare,
        group: 'context',
        defaultData: {
            title: 'Повысить Tier',
            actionType: 'tier_upgrade'
        }
    }
};
