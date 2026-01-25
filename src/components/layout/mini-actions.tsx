"use client";

import { Icon } from '@gravity-ui/uikit';
import { Plus, Bell, Gear, ChartColumn } from '@gravity-ui/icons';

export function GeneralMiniActions() {
    const actions = [
        { icon: Plus, label: 'Добавить' },
        { icon: Bell, label: 'Уведомления' },
        { icon: ChartColumn, label: 'Аналитика' },
        { icon: Gear, label: 'Настройки' },
    ];

    return (
        <div className="flex flex-col items-center gap-1.5 p-2">
            {actions.map((action, index) => (
                <button
                    key={index}
                    className="w-10 h-10 rounded-lg bg-background hover:bg-surface-hover flex items-center justify-center transition-colors"
                    title={action.label}
                >
                    <Icon data={action.icon} size={16} className="text-foreground" />
                </button>
            ))}
        </div>
    );
}
