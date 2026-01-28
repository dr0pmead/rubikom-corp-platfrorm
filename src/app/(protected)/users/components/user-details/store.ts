import { create } from 'zustand';
import type { UserListItem } from '../UsersTable/types';

export type UserDetailsTab = "overview" | "access" | "hr";

interface UserDetailsState {
    isOpen: boolean;
    selectedUser: UserListItem | null;
    activeTab: UserDetailsTab;

    // Actions
    openUser: (user: UserListItem, tab?: UserDetailsTab) => void;
    closeUser: () => void;
    setTab: (tab: UserDetailsTab) => void;
}

export const useUserDetailsStore = create<UserDetailsState>((set) => ({
    isOpen: false,
    selectedUser: null,
    activeTab: "overview",

    openUser: (user, tab = "overview") =>
        set({ isOpen: true, selectedUser: user, activeTab: tab }),

    closeUser: () =>
        set({ isOpen: false }), // Keep user for exit animation if handled carefully, otherwise null

    setTab: (tab) =>
        set({ activeTab: tab }),
}));
