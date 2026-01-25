"use client";

import { Icon } from '@gravity-ui/uikit';
import { At, Paperclip, FileText, QuoteOpen } from '@gravity-ui/icons';
import { useState } from 'react';

type PostType = 'message' | 'task' | 'event' | 'poll';

export function PostEditor() {
    const [isExpanded, setIsExpanded] = useState(false);
    const [activeTab, setActiveTab] = useState<PostType>('message');
    const [content, setContent] = useState('');

    const tabs = [
        { id: 'message' as PostType, label: 'СООБЩЕНИЕ' },
        { id: 'task' as PostType, label: 'ЗАДАЧА' },
        { id: 'event' as PostType, label: 'СОБЫТИЕ' },
        { id: 'poll' as PostType, label: 'ОПРОС' },
    ];

    const toolbarButtons = [
        { icon: At, label: 'Упомянуть', action: () => { } },
        { icon: Paperclip, label: 'Прикрепить файл', action: () => { } },
        { icon: FileText, label: 'Создать документ', action: () => { } },
        { icon: QuoteOpen, label: 'Цитата', action: () => { } },
    ];

    return (
        <div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="bg-card rounded-[24px] overflow-hidden hover:shadow-lg transition-all duration-300"
            style={{
                boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.05)',
            }}
        >
            {/* Tabs - Always Visible */}
            <div className="flex items-center border-b border-border/50 px-1">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => {
                            setActiveTab(tab.id);
                            setIsExpanded(true);
                        }}
                        className={`
                            relative px-5 py-3.5 text-[13px] font-semibold transition-all duration-200
                            ${activeTab === tab.id
                                ? 'text-brand-red'
                                : 'text-foreground/60 hover:text-foreground/80'
                            }
                        `}
                    >
                        {tab.label}
                        {activeTab === tab.id && (
                            <div
                                layoutId="activeTab"
                                className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"
                                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            />
                        )}
                    </button>
                ))}
                <button className="ml-auto px-4 py-3.5 text-[13px] font-semibold text-foreground/60 hover:text-foreground/80 transition-colors">
                    ЕЩЁ ▼
                </button>
            </div>

            {/* Content Area - Animated */}
            
                {!isExpanded ? (
                    // Collapsed State - Simple Text
                    <div
                        key="collapsed"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                    >
                        <div
                            className="p-5 cursor-text"
                            onClick={() => setIsExpanded(true)}
                        >
                            <div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1, duration: 0.2 }}
                                className="text-[14.5px] text-foreground/50 font-normal"
                            >
                                Написать сообщение ...
                            </div>
                        </div>
                    </div>
                ) : (
                    // Expanded State - Full Editor (NO AVATAR)
                    <div
                        key="expanded"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                    >
                        <div className="p-5">
                            {/* Textarea - NO AVATAR */}
                            <div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1, duration: 0.2 }}
                                className="mb-4"
                            >
                                <textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Нажмите @, чтобы кого-то упомянуть, или пробел для запуска CoPilot"
                                    className="w-full min-h-[120px] px-0 py-0 bg-transparent border-none text-[14.5px] text-foreground placeholder:text-foreground/50 placeholder:font-normal focus:outline-none resize-none"
                                    autoFocus
                                />
                            </div>

                            {/* Toolbar */}
                            <div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.15, duration: 0.2 }}
                                className="flex items-center gap-1 pt-4 border-t border-border/50"
                            >
                                {toolbarButtons.map((button, index) => (
                                    <div
                                        key={index}
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: 0.2 + index * 0.03, duration: 0.15 }}
                                        onClick={button.action}
                                        className="flex items-center gap-2 px-3 py-2 text-foreground/60 hover:text-foreground hover:bg-foreground/[0.04] rounded-[10px] transition-all"
                                        title={button.label}
                                    >
                                        <Icon data={button.icon} size={18} />
                                    </div>
                                ))}

                                <div className="flex-1" />

                                {/* Recipient */}
                                <div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.25, duration: 0.2 }}
                                    className="flex items-center gap-2 text-[13px] text-foreground/60"
                                >
                                    <span className="font-medium">Кому:</span>
                                    <button className="text-brand-red hover:underline font-semibold">
                                        + Добавить сотрудников, группы или отделы
                                    </button>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3, duration: 0.2 }}
                                className="flex items-center gap-3 mt-4 pt-4 border-t border-border/50"
                            >
                                <button className="px-6 py-2.5 bg-brand-red text-white rounded-[12px] text-[14px] font-semibold hover:bg-brand-red/90 transition-colors">
                                    ОТПРАВИТЬ
                                </button>
                                <button
                                    onClick={() => {
                                        setIsExpanded(false);
                                        setContent('');
                                    }}
                                    className="px-6 py-2.5 text-foreground/70 hover:text-foreground text-[14px] font-semibold transition-colors"
                                >
                                    ОТМЕНИТЬ
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            
        </div>
    );
}
