"use client";

import { Icon } from '@gravity-ui/uikit';
import { Magnifier, Bell, Person } from '@gravity-ui/icons';

export function TopSidebar() {
    return (
        <div className="flex items-center justify-between h-full">
            {/* Left: Search */}
            <div className="flex items-center gap-4 flex-1 max-w-lg">
                <div className="relative flex-1">
                    <Icon data={Magnifier} size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                        type="text"
                        placeholder="Поиск..."
                        className="w-full h-11 pl-12 pr-4 bg-surface border border-border rounded-2xl text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-brand-red/50 focus:shadow-sm transition-all duration-300"
                    />
                </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-3">
                <button
                    className="w-11 h-11 rounded-2xl bg-surface hover:bg-surface-hover flex items-center justify-center transition-all duration-300 hover:shadow-sm"
                    title="Уведомления"
                    style={{ boxShadow: 'var(--shadow-sm)' }}
                >
                    <Icon data={Bell} size={20} className="text-foreground" />
                </button>
                <div
                    className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-surface hover:bg-surface-hover transition-all duration-300 cursor-pointer hover:shadow-sm"
                    style={{ boxShadow: 'var(--shadow-sm)' }}
                >
                    <div className="w-8 h-8 rounded-xl bg-brand-red/10 flex items-center justify-center">
                        <Icon data={Person} size={18} className="text-brand-red" />
                    </div>
                    <span className="text-sm font-semibold text-foreground">Админ</span>
                </div>
            </div>
        </div>
    );
}
