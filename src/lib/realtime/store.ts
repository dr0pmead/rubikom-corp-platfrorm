import { create } from 'zustand';

interface UserPresence {
    lastSeen?: number;
    status: 'online' | 'offline';
}

interface PresenceState {
    users: Record<string, UserPresence>;

    // Actions
    setOnline: (userId: string) => void;
    setOffline: (userId: string) => void;
    setSnapshot: (userIds: string[]) => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
    users: {},

    setOnline: (userId) => set((state) => ({
        users: { ...state.users, [userId]: { status: 'online', lastSeen: Date.now() } }
    })),

    setOffline: (userId) => set((state) => ({
        users: { ...state.users, [userId]: { status: 'offline', lastSeen: Date.now() } }
    })),

    setSnapshot: (userIds) => {
        const now = Date.now();
        const nextUsers: Record<string, UserPresence> = {};

        userIds.forEach(id => {
            nextUsers[id] = { status: 'online', lastSeen: now };
        });

        set({ users: nextUsers });
    }
}));
