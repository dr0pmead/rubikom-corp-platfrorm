import {
    Diamond,
    Calendar,
    Bell,
    ListCheck,
    Globe,
    Database,
    Funnel,
    LayoutList
} from '@gravity-ui/icons';
import { NodeRegistryItem } from './types';

export const COMMON_NODES: Record<string, NodeRegistryItem> = {
    // Flow Control
    'condition': {
        type: 'condition',
        label: 'Условие',
        icon: Diamond,
        group: 'control',
        description: 'Проверка данных (If/Else)'
    },
    'switch': {
        type: 'switch',
        label: 'Переключатель',
        icon: Funnel,
        group: 'control',
        description: 'Множественный выбор'
    },
    'delay': {
        type: 'delay',
        label: 'Таймер',
        icon: Calendar,
        group: 'control',
        description: 'Задержка выполнения'
    },

    // Communication
    'notification': {
        type: 'notification',
        label: 'Отправить уведомление',
        icon: Bell,
        group: 'communication',
        description: 'Email, SMS, Push'
    },
    'task': {
        type: 'task',
        label: 'Создать задачу',
        icon: ListCheck,
        group: 'communication',
        description: 'Задача для сотрудника'
    },

    // Data & Tech
    'http': {
        type: 'http',
        label: 'HTTP Запрос',
        icon: Globe,
        group: 'data',
        description: 'Webhook / API Call'
    },
    'set-variable': {
        type: 'set-variable',
        label: 'Изменить переменную',
        icon: Database,
        group: 'data',
        description: 'Обновить данные'
    }
};
