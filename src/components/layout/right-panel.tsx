"use client";

import { OnlineEmployees, Birthdays } from "@/components/ui/right-panel-widgets";

export function RightPanel() {
    const onlineEmployees = [
        { name: 'Иван Иванов', initials: 'ИИ' },
        { name: 'Мария Петрова', initials: 'МП' },
        { name: 'Алексей Сидоров', initials: 'АС' },
        { name: 'Елена Смирнова', initials: 'ЕС' },
        { name: 'Дмитрий Козлов', initials: 'ДК' },
        { name: 'Анна Волкова', initials: 'АВ' },
        { name: 'Сергей Морозов', initials: 'СМ' },
    ];

    const birthdays = [
        { name: 'Бегалимова Элеонора', initials: 'БЭ', date: '26 января' },
        { name: 'Батовская Алина', initials: 'БА', date: '26 января' },
        { name: 'Карашашева Элеонора', initials: 'КЭ', date: '26 января' },
        { name: 'Широкова Ольга', initials: 'ШО', date: '29 января' },
    ];

    return (
        <div className="space-y-6">
            <OnlineEmployees employees={onlineEmployees} totalCount={101} />
            <Birthdays birthdays={birthdays} />
        </div>
    );
}
