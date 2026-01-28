import React, { useState } from 'react';
import { motion, AnimatePresence, MotionValue } from 'framer-motion';
import { Icon } from '@gravity-ui/uikit';
import { ChevronRight, File, Gear, Shield, Globe, Database, Bars, ArrowRotateRight, Person } from '@gravity-ui/icons';

// --- DEFINITIONS ---

type MenuItem = {
    id: string;
    label: string;
    description: string;
    icon: any;
    type: string; // Internal type for the node
};

type MenuGroup = {
    id: string;
    label: string;
    icon?: any; // Optional icon for the group itself
    items: MenuItem[];
};

// MOCK DATA (resembling the screenshot)
const MENU_GROUPS: MenuGroup[] = [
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
    // ... Fillers types ...
    { id: 'app_actions', label: 'Действия приложений', items: [] },
    { id: 'hl_blocks', label: 'HL-блоки', items: [] },
    { id: 'calendar', label: 'Календарь', items: [] },
    { id: 'drive', label: 'Диск', items: [] },
];

export const ContextNodeMenu = ({
    x,
    y,
    onSelect,
    onClose
}: {
    x: number | MotionValue<number>;
    y: number | MotionValue<number>;
    onSelect: (type: string) => void;
    onClose: () => void;
}) => {
    const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);

    // Get active items based on hover
    const activeGroup = MENU_GROUPS.find(g => g.id === hoveredGroupId);

    return (
        <motion.div
            className="absolute z-50 flex items-start gap-1 pointer-events-auto"
            style={{ left: x, top: y }}
            onClick={(e) => e.stopPropagation()}
            onMouseLeave={() => setHoveredGroupId(null)}
        >
            {/* MAIN GROUPS LIST */}
            <motion.div
                className="bg-[var(--color-surface)] shadow-md rounded-xl overflow-hidden py-1 w-[220px] flex flex-col"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.1 }}
            >
                {MENU_GROUPS.map(group => (
                    <div
                        key={group.id}
                        className={`
                            px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-between
                            ${hoveredGroupId === group.id
                                ? 'bg-[var(--surface-hover)] text-[var(--color-foreground)]'
                                : 'text-[var(--color-muted-foreground)] hover:bg-[var(--surface-hover)]'}
                        `}
                        onMouseEnter={() => setHoveredGroupId(group.id)}
                    >
                        <span>{group.label}</span>
                        <Icon data={ChevronRight} size={12} className="opacity-40" />
                    </div>
                ))}
            </motion.div>

            {/* SUB-MENU (ITEMS) */}
            <AnimatePresence>
                {activeGroup && activeGroup.items.length > 0 && (
                    <motion.div
                        key={activeGroup.id}
                        className="bg-[var(--color-surface)] shadow-md rounded-xl overflow-y-auto max-h-[400px] w-[320px] py-1 absolute left-[225px] top-0"
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -5 }}
                        transition={{ duration: 0.1 }}
                    >
                        {activeGroup.items.map(item => (
                            <div
                                key={item.id}
                                className="group px-3 py-2.5 hover:bg-[var(--surface-hover)] cursor-pointer flex items-start gap-3 transition-colors"
                                onClick={() => {
                                    onSelect(item.type);
                                    onClose();
                                }}
                            >
                                <div className="mt-0.5 p-1.5 rounded bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:bg-[var(--color-primary)]/20 transition-colors">
                                    <Icon data={item.icon} size={14} />
                                </div>
                                <div className="flex-1">
                                    <div className="text-[13px] font-semibold text-[var(--color-foreground)] mb-0.5">
                                        {item.label}
                                    </div>
                                    <div className="text-[11px] text-[var(--color-muted-foreground)] leading-tight">
                                        {item.description}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
