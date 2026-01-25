
import React from 'react';
import { Card, Text, Icon } from '@gravity-ui/uikit';
import { FilePlus, Shield, Gear, Envelope } from '@gravity-ui/icons';

// Example categories as per screenshot (Processing, Tasks, Constructions, Notifications)
const categories = [
    {
        title: 'Обработка документа',
        items: [
            { id: 'approve', label: 'Утверждение документа', icon: FilePlus },
            { id: 'edit', label: 'Изменение документа', icon: Gear },
            { id: 'lock', label: 'Блокировка документа', icon: Shield },
        ]
    },
    {
        title: 'Уведомления',
        items: [
            { id: 'notify_user', label: 'Уведомление пользователя', icon: Envelope },
            { id: 'notify_group', label: 'Сообщение в чат', icon: Envelope },
        ]
    }
];

export const ActionSidebar = () => {
    const onDragStart = (event: React.DragEvent, nodeType: string, label: string) => {
        event.dataTransfer.setData('application/reactflow', nodeType);
        event.dataTransfer.setData('application/reactflow-label', label);
        event.dataTransfer.effectAllowed = 'move';
    };

    return (
        <div className="w-[300px] bg-zinc-900 border-l border-white/10 flex flex-col h-full overflow-y-auto">
            {categories.map((cat, i) => (
                <div key={i} className="mb-2">
                    <div className="px-4 py-2 bg-zinc-800/50 border-b border-white/5">
                        <Text variant="subheader-1" className="text-zinc-400 font-semibold text-xs uppercase tracking-wider">
                            {cat.title}
                        </Text>
                    </div>
                    <div className="p-2 space-y-1">
                        {cat.items.map(item => (
                            <div
                                key={item.id}
                                className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-grab active:cursor-grabbing border border-transparent hover:border-white/10 transition-colors"
                                draggable
                                onDragStart={(e) => onDragStart(e, 'user', item.label)} // Using 'user' type for now as placeholder
                            >
                                <div className="p-1.5 rounded bg-zinc-800 text-zinc-400">
                                    <Icon data={item.icon} size={14} />
                                </div>
                                <Text variant="body-1" className="text-zinc-300 text-sm">
                                    {item.label}
                                </Text>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
};
