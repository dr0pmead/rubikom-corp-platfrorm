import { create } from 'zustand';

// ─── Types ───────────────────────────────────────────────────────────────

export type MessageDirection = 'INBOUND' | 'OUTBOUND';
export type SenderType = 'AI' | 'HUMAN' | 'CANDIDATE';
export type MessageStatus = 'sent' | 'delivered' | 'read' | 'failed' | 'received';
export type ConversationMode = 'AI_AUTO' | 'HUMAN_MANUAL';

export interface ChatMessage {
    id: string;
    profileId: string;
    direction: MessageDirection;
    senderType: SenderType;
    content: string | null;
    wabaMessageId: string | null;
    status: MessageStatus;
    createdAt: string;
}

export interface ChatProfile {
    id: string;
    taskId: string;
    externalId: string;
    contactPhone: string | null;
    aiScore: number | null;
    status: string;
    conversationMode: ConversationMode;
    positionName?: string;
    lastMessage?: ChatMessage;
    unreadCount: number;
}

// ─── Store ───────────────────────────────────────────────────────────────

interface HunterChatState {
    // Profile list (inbox sidebar)
    profiles: ChatProfile[];
    selectedProfileId: string | null;

    // Messages for selected profile
    messages: ChatMessage[];
    isLoadingMessages: boolean;

    // Connection state
    isConnected: boolean;

    // Actions
    setProfiles: (profiles: ChatProfile[]) => void;
    selectProfile: (profileId: string | null) => void;
    setMessages: (messages: ChatMessage[]) => void;
    setLoadingMessages: (loading: boolean) => void;
    setConnected: (connected: boolean) => void;

    // Real-time updates
    addMessage: (message: ChatMessage) => void;
    updateMessageStatus: (wabaMessageId: string, status: MessageStatus) => void;
    updateProfileMode: (profileId: string, mode: ConversationMode) => void;
}

export const useHunterChatStore = create<HunterChatState>((set, get) => ({
    profiles: [],
    selectedProfileId: null,
    messages: [],
    isLoadingMessages: false,
    isConnected: false,

    setProfiles: (profiles) => set({ profiles }),

    selectProfile: (profileId) => set({
        selectedProfileId: profileId,
        messages: [],
        isLoadingMessages: !!profileId,
    }),

    setMessages: (messages) => set({ messages, isLoadingMessages: false }),
    setLoadingMessages: (loading) => set({ isLoadingMessages: loading }),
    setConnected: (connected) => set({ isConnected: connected }),

    // ─── Real-time: new message arrived ──────────────────────────────
    addMessage: (message) => {
        const state = get();

        // Update messages if this profile is selected
        if (state.selectedProfileId === message.profileId) {
            set(s => ({
                messages: [...s.messages, message],
            }));
        }

        // Update profile in sidebar (last message + unread count)
        set(s => ({
            profiles: s.profiles.map(p =>
                p.id === message.profileId
                    ? {
                        ...p,
                        lastMessage: message,
                        unreadCount: message.direction === 'INBOUND' && s.selectedProfileId !== p.id
                            ? p.unreadCount + 1
                            : p.unreadCount,
                    }
                    : p
            ),
        }));
    },

    // ─── Real-time: message status update ────────────────────────────
    updateMessageStatus: (wabaMessageId, status) => {
        set(s => ({
            messages: s.messages.map(m =>
                m.wabaMessageId === wabaMessageId
                    ? { ...m, status }
                    : m
            ),
        }));
    },

    // ─── Real-time: conversation mode changed ────────────────────────
    updateProfileMode: (profileId, mode) => {
        set(s => ({
            profiles: s.profiles.map(p =>
                p.id === profileId
                    ? { ...p, conversationMode: mode }
                    : p
            ),
        }));
    },
}));
