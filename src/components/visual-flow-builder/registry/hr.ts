import { Persons, FileText, Envelope } from '@gravity-ui/icons';
import { NodeRegistryItem } from './types';

export const HR_NODES: Record<string, NodeRegistryItem> = {
    'create_candidate': {
        type: 'action',
        label: 'Создать кандидата',
        icon: Persons,
        group: 'context',
        defaultData: {
            title: 'Создать кандидата',
            actionType: 'create_candidate',
            description: 'Регистрация в базе'
        }
    },
    'schedule_interview': {
        type: 'action',
        label: 'Назначить интервью',
        icon: FileText, // TODO: Better icon
        group: 'context',
        defaultData: {
            title: 'Интервью',
            actionType: 'schedule_interview',
            description: 'Выбор слота'
        }
    },
    'send_offer': {
        type: 'action',
        label: 'Отправить оффер',
        icon: Envelope,
        group: 'context',
        defaultData: {
            title: 'Отправить оффер',
            actionType: 'send_offer',
            description: 'Email с предложением'
        }
    }
};
