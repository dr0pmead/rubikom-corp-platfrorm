import {
    ChevronRight,
    File,
    Gear,
    Shield,
    Globe,
    Database,
    Bars,
    ArrowRotateRight,
    Person,
    Diamond
} from '@gravity-ui/icons';

export type MenuItem = {
    id: string;
    label: string;
    description: string;
    icon: any;
    type: string;
};

export type MenuGroup = {
    id: string;
    label: string;
    icon?: any;
    items: MenuItem[];
};

export const NODE_LIBRARY: MenuGroup[] = [
    {
        id: 'docs',
        label: 'Обработка документа',
        items: [
            { id: 'read_list', label: 'Чтение элемента списка', description: 'Позволяет получить коды полей документа', icon: Bars, type: 'action' },
            { id: 'lock_doc', label: 'Блокировка документа', description: 'Блокировка документа', icon: Shield, type: 'action' },
            { id: 'change_doc', label: 'Изменение документа', description: 'Изменяет или добавляет данные', icon: File, type: 'action' },
        ]
    },
    {
        id: 'tasks',
        label: 'Задания',
        items: [
            { id: 'approve', label: 'Утверждение документа', description: 'Задание на утверждение', icon: Person, type: 'approval' },
            { id: 'review', label: 'Ознакомление', description: 'Задание на ознакомление', icon: File, type: 'action' },
        ]
    },
    {
        id: 'constructions',
        label: 'Конструкции',
        items: [
            { id: 'condition', label: 'Условие', description: 'Ветвление процесса', icon: Globe, type: 'condition' },
            { id: 'loop', label: 'Цикл', description: 'Повторение действий', icon: ArrowRotateRight, type: 'loop' },
        ]
    },
    {
        id: 'crm',
        label: 'CRM',
        items: [
            { id: 'create_lead', label: 'Создать лид', description: 'Создание нового лида', icon: Database, type: 'action' },
            { id: 'update_deal', label: 'Обновить сделку', description: 'Изменение стадии сделки', icon: Database, type: 'action' },
        ]
    },
    { id: 'app_actions', label: 'Действия приложений', items: [] },
    { id: 'hl_blocks', label: 'HL-блоки', items: [] },
    { id: 'calendar', label: 'Календарь', items: [] },
    { id: 'drive', label: 'Диск', items: [] },
];
