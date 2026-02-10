'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useHunterSignalR } from '@/lib/hunter/signalr';
import { useHunterChatStore, type ChatMessage, type ConversationMode } from '@/lib/hunter/store';
import { fetchChatMessages, sendManualMessage, switchConversationMode } from '@/lib/hunter/api';
import './inbox.css';

// ─── Status Icons ────────────────────────────────────────────────────────

function MessageStatusIcon({ status }: { status: string }) {
    switch (status) {
        case 'sent':
            return <span className="msg-status msg-status--sent" title="Отправлено">✓</span>;
        case 'delivered':
            return <span className="msg-status msg-status--delivered" title="Доставлено">✓✓</span>;
        case 'read':
            return <span className="msg-status msg-status--read" title="Прочитано">✓✓</span>;
        case 'failed':
            return <span className="msg-status msg-status--failed" title="Ошибка">✗</span>;
        default:
            return null;
    }
}

// ─── Sender Badge ────────────────────────────────────────────────────────

function SenderBadge({ type }: { type: string }) {
    const labels: Record<string, { label: string; className: string }> = {
        AI: { label: 'AI', className: 'sender-badge--ai' },
        HUMAN: { label: 'HR', className: 'sender-badge--human' },
        CANDIDATE: { label: '', className: '' },
    };
    const info = labels[type];
    if (!info?.label) return null;
    return <span className={`sender-badge ${info.className}`}>{info.label}</span>;
}

// ─── Chat Bubble ─────────────────────────────────────────────────────────

function ChatBubble({ message }: { message: ChatMessage }) {
    const isOutbound = message.direction === 'OUTBOUND';
    const time = new Date(message.createdAt).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
    });

    return (
        <div className={`chat-bubble ${isOutbound ? 'chat-bubble--outbound' : 'chat-bubble--inbound'}`}>
            {isOutbound && <SenderBadge type={message.senderType} />}
            <div className="chat-bubble__content">
                {message.content || <em className="chat-bubble__empty">Медиа-сообщение</em>}
            </div>
            <div className="chat-bubble__meta">
                <span className="chat-bubble__time">{time}</span>
                {isOutbound && <MessageStatusIcon status={message.status} />}
            </div>
        </div>
    );
}

// ─── Profile Sidebar Item ────────────────────────────────────────────────

function ProfileItem({
    profile,
    isSelected,
    onSelect,
}: {
    profile: ReturnType<typeof useHunterChatStore.getState>['profiles'][0];
    isSelected: boolean;
    onSelect: () => void;
}) {
    const scoreColor = (profile.aiScore ?? 0) >= 80 ? 'var(--score-high)' :
        (profile.aiScore ?? 0) >= 60 ? 'var(--score-mid)' : 'var(--score-low)';

    return (
        <button
            className={`profile-item ${isSelected ? 'profile-item--selected' : ''}`}
            onClick={onSelect}
        >
            <div className="profile-item__avatar">
                <span className="profile-item__score" style={{ borderColor: scoreColor }}>
                    {profile.aiScore ?? '—'}
                </span>
            </div>
            <div className="profile-item__info">
                <div className="profile-item__name">
                    {profile.contactPhone || profile.externalId}
                </div>
                <div className="profile-item__preview">
                    {profile.lastMessage?.content?.slice(0, 50) || 'Нет сообщений'}
                </div>
            </div>
            <div className="profile-item__badges">
                {profile.conversationMode === 'HUMAN_MANUAL' && (
                    <span className="mode-badge mode-badge--manual" title="Ручной режим">🔴</span>
                )}
                {profile.unreadCount > 0 && (
                    <span className="unread-badge">{profile.unreadCount}</span>
                )}
            </div>
        </button>
    );
}

// ─── Message Input ───────────────────────────────────────────────────────

function MessageInput({ profileId, disabled }: { profileId: string; disabled?: boolean }) {
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);

    const handleSend = useCallback(async () => {
        if (!text.trim() || sending) return;

        setSending(true);
        try {
            await sendManualMessage(profileId, text.trim());
            setText('');
        } catch (err) {
            console.error('Failed to send:', err);
        } finally {
            setSending(false);
        }
    }, [profileId, text, sending]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    }, [handleSend]);

    return (
        <div className="message-input">
            <textarea
                className="message-input__field"
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={disabled ? 'Нет контакта для отправки' : 'Введите сообщение...'}
                disabled={disabled || sending}
                rows={1}
            />
            <button
                className="message-input__send"
                onClick={handleSend}
                disabled={!text.trim() || sending || disabled}
                title="Отправить"
            >
                {sending ? '⏳' : '➤'}
            </button>
        </div>
    );
}

// ─── Mode Toggle ─────────────────────────────────────────────────────────

function ModeToggle({ profileId, mode }: { profileId: string; mode: ConversationMode }) {
    const [switching, setSwitching] = useState(false);
    const isManual = mode === 'HUMAN_MANUAL';

    const toggle = useCallback(async () => {
        setSwitching(true);
        const newMode: ConversationMode = isManual ? 'AI_AUTO' : 'HUMAN_MANUAL';
        try {
            await switchConversationMode(profileId, newMode);
            useHunterChatStore.getState().updateProfileMode(profileId, newMode);
        } catch (err) {
            console.error('Mode switch failed:', err);
        } finally {
            setSwitching(false);
        }
    }, [profileId, isManual]);

    return (
        <button
            className={`mode-toggle ${isManual ? 'mode-toggle--manual' : 'mode-toggle--auto'}`}
            onClick={toggle}
            disabled={switching}
            title={isManual ? 'Переключить на AI-бота' : 'Переключить на ручной режим'}
        >
            {switching ? '⏳' : isManual ? '🤚 Ручной режим' : '🤖 AI-бот'}
        </button>
    );
}

// ─── Main Component ──────────────────────────────────────────────────────

export default function HunterInboxPage() {
    // SignalR connection (pass taskId when available)
    useHunterSignalR();

    const profiles = useHunterChatStore(s => s.profiles);
    const selectedProfileId = useHunterChatStore(s => s.selectedProfileId);
    const messages = useHunterChatStore(s => s.messages);
    const isLoadingMessages = useHunterChatStore(s => s.isLoadingMessages);
    const isConnected = useHunterChatStore(s => s.isConnected);

    const selectProfile = useHunterChatStore(s => s.selectProfile);
    const setMessages = useHunterChatStore(s => s.setMessages);

    const selectedProfile = profiles.find(p => p.id === selectedProfileId);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Load messages when profile selected
    useEffect(() => {
        if (!selectedProfileId) return;

        let cancelled = false;
        fetchChatMessages(selectedProfileId)
            .then(msgs => {
                if (!cancelled) setMessages(msgs);
            })
            .catch(err => {
                console.error('Failed to load messages:', err);
                if (!cancelled) setMessages([]);
            });

        return () => { cancelled = true; };
    }, [selectedProfileId, setMessages]);

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    return (
        <div className="hunter-inbox">
            {/* ─── Sidebar ─────────────────────────────────────────── */}
            <aside className="hunter-inbox__sidebar">
                <div className="hunter-inbox__sidebar-header">
                    <h2 className="hunter-inbox__title">Hunter Inbox</h2>
                    <div className={`connection-dot ${isConnected ? 'connection-dot--online' : 'connection-dot--offline'}`}
                        title={isConnected ? 'Подключено' : 'Отключено'} />
                </div>

                <div className="hunter-inbox__profiles">
                    {profiles.length === 0 ? (
                        <div className="hunter-inbox__empty">
                            <p>Нет активных диалогов</p>
                            <p className="hunter-inbox__hint">
                                Диалоги появятся когда StalkerWorker отправит первые приглашения
                            </p>
                        </div>
                    ) : (
                        profiles.map(profile => (
                            <ProfileItem
                                key={profile.id}
                                profile={profile}
                                isSelected={selectedProfileId === profile.id}
                                onSelect={() => selectProfile(profile.id)}
                            />
                        ))
                    )}
                </div>
            </aside>

            {/* ─── Chat Area ───────────────────────────────────────── */}
            <main className="hunter-inbox__chat">
                {!selectedProfileId ? (
                    <div className="hunter-inbox__no-chat">
                        <div className="hunter-inbox__no-chat-icon">💬</div>
                        <p>Выберите диалог слева</p>
                    </div>
                ) : (
                    <>
                        {/* Chat Header */}
                        <div className={`chat-header ${selectedProfile?.conversationMode === 'HUMAN_MANUAL' ? 'chat-header--manual' : ''}`}>
                            <div className="chat-header__info">
                                <span className="chat-header__phone">
                                    {selectedProfile?.contactPhone || 'Без номера'}
                                </span>
                                <span className="chat-header__score">
                                    AI Score: {selectedProfile?.aiScore ?? '—'}
                                </span>
                                <span className="chat-header__status">
                                    {selectedProfile?.status}
                                </span>
                            </div>
                            {selectedProfile && (
                                <ModeToggle
                                    profileId={selectedProfile.id}
                                    mode={selectedProfile.conversationMode}
                                />
                            )}
                        </div>

                        {/* Messages */}
                        <div className="chat-messages">
                            {isLoadingMessages ? (
                                <div className="chat-messages__loading">
                                    <div className="chat-messages__spinner" />
                                    Загрузка сообщений...
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="chat-messages__empty">
                                    Сообщений пока нет. Приглашение отправлено.
                                </div>
                            ) : (
                                messages.map(msg => (
                                    <ChatBubble key={msg.id} message={msg} />
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        <MessageInput
                            profileId={selectedProfileId}
                            disabled={!selectedProfile?.contactPhone}
                        />
                    </>
                )}
            </main>
        </div>
    );
}
