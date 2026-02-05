"use client";

import { useEffect, useState } from "react";
import { listUsers } from "@/lib/users/api";
import { getHrFileUrl } from "@/lib/hr/api/files";
import { getHrProfile } from "@/lib/hr/api/profile";
import { usePresenceStore } from "@/lib/realtime/store";
import { UsersList, type UserSummary } from "./users-list";

interface UsersRailWidgetProps {
    visible: boolean;
    users?: UserSummary[];
}

export function UsersRailWidget({ visible, users: providedUsers }: UsersRailWidgetProps) {
    const [fetchedUsers, setFetchedUsers] = useState<UserSummary[]>([]);
    const onlineUsers = usePresenceStore((state) => state.users);

    useEffect(() => {
        if (!visible) return;
        if (providedUsers && providedUsers.length > 0) return;
        let mounted = true;

        // Fetch users and then their profiles to get avatars
        const loadData = async () => {
            console.log("[UsersRail] Starting loadData...");
            try {
                const res = await listUsers(undefined, 1, 20);
                console.log("[UsersRail] listUsers result:", res?.items?.length);
                if (!mounted) return;

                // Map base user data from API
                const baseUsers = res.items.map(u => ({
                    id: u.userId,
                    name: `${u.firstName} ${u.lastName}`,
                    initials: `${u.firstName[0] || ""}${u.lastName[0] || ""}`.toUpperCase(),
                    // Online status controlled by presence store now, but we init with offline default
                    online: false,
                    userId: u.userId
                }));

                // Parallel fetch of profiles for avatars
                const enriched = await Promise.all(baseUsers.map(async (u) => {
                    try {
                        console.log(`[UsersRail] Fetching profile for ${u.userId}`);
                        const profileRes = await getHrProfile(u.userId);
                        console.log(`[UsersRail] Profile res for ${u.userId}:`, profileRes.status);
                        let avatarUrl: string | undefined;
                        if (profileRes.status === "ok" && profileRes.profile.photoFileId) {
                            avatarUrl = getHrFileUrl(u.userId, profileRes.profile.photoFileId);
                            console.log(`[UsersRail] Avatar URL for ${u.userId}:`, avatarUrl);
                        }
                        return { ...u, avatarUrl };
                    } catch (e) {
                        console.error(`[UsersRail] Failed profile fetch for ${u.userId}`, e);
                        return u;
                    }
                }));

                if (mounted) {
                    console.log("[UsersRail] Setting fetched users:", enriched.length);
                    setFetchedUsers(enriched);
                }
            } catch (e) {
                console.error("Failed to load users rail", e);
            }
        };

        void loadData();

        return () => { mounted = false; };
    }, [visible, providedUsers]);

    // Merge fetched users with real-time presence data
    const usersWithPresence = (providedUsers && providedUsers.length > 0 ? providedUsers : fetchedUsers).map(u => ({
        ...u,
        online: !!onlineUsers[u.id] && onlineUsers[u.id].status === 'online'
    }));

    if (!visible) return null;

    return (
        <div className="w-full flex-1 min-h-0 flex flex-col items-center overflow-y-auto scrollbar-hide pointer-events-auto">
            <div className="w-full h-px bg-border/40 mb-4 flex-none" />
            <UsersList visible={true} users={usersWithPresence} />
        </div>
    );
}
