'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Play, GitBranch, Repeat, MousePointer2 } from 'lucide-react';

interface SidebarProps {
    onCreateNode: (kind: string, e: React.PointerEvent) => void;
}

export const Sidebar = ({ onCreateNode }: SidebarProps) => {

    const items = [
        { kind: 'action', label: 'Action', icon: Play, color: 'text-blue-500' },
        { kind: 'condition', label: 'Condition', icon: GitBranch, color: 'text-yellow-500' },
        { kind: 'loop', label: 'Loop', icon: Repeat, color: 'text-green-500' },
    ];

    return (
        <div className="w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider">Components</h2>

            <div className="flex flex-col gap-2">
                {items.map(item => (
                    <div
                        key={item.kind}
                        className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-grab active:cursor-grabbing transition-colors bg-zinc-50 dark:bg-zinc-900/50"
                        onPointerDown={(e) => onCreateNode(item.kind, e)}
                    >
                        <div className={cn("p-2 rounded-lg bg-white dark:bg-zinc-800 shadow-sm", item.color)}>
                            <item.icon size={16} />
                        </div>
                        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                            {item.label}
                        </span>
                    </div>
                ))}
            </div>

            <div className="mt-auto bg-blue-50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-800/20">
                <div className="flex items-start gap-3">
                    <MousePointer2 className="w-4 h-4 text-blue-500 mt-1" />
                    <div>
                        <h4 className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">Drag & Drop</h4>
                        <p className="text-[10px] text-blue-600/80 dark:text-blue-400/60 leading-relaxed">
                            Drag items from this sidebar onto the canvas to create new nodes.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
