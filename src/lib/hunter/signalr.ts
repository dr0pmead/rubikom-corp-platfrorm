'use client';

import { useEffect, useRef, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';
import { getApiOriginFallback } from '@/lib/api/origin';
import { useHunterChatStore, type ChatMessage, type MessageStatus, type ConversationMode } from './store';

const HUB_PATH = '/api/hunter/hubs/hunter';  // Routed through Gateway proxy

let connection: signalR.HubConnection | null = null;
let connectionPromise: Promise<void> | null = null;

function getHubUrl(): string {
    const base = getApiOriginFallback().replace(/\/+$/, '');
    return base ? `${base}${HUB_PATH}` : HUB_PATH;
}

function getOrCreateConnection(): signalR.HubConnection {
    if (connection) return connection;

    connection = new signalR.HubConnectionBuilder()
        .withUrl(getHubUrl(), {
            withCredentials: true,
            transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
        })
        .withAutomaticReconnect([0, 1000, 2000, 5000, 10000, 30000])
        .configureLogging(signalR.LogLevel.Warning)
        .build();

    return connection;
}

/**
 * Hook to manage Hunter SignalR connection lifecycle.
 * Call once at the page level (HunterInbox).
 */
export function useHunterSignalR(taskId?: string) {
    const taskIdRef = useRef(taskId);
    taskIdRef.current = taskId;

    const store = useHunterChatStore;

    useEffect(() => {
        const conn = getOrCreateConnection();

        // ─── Event Handlers ──────────────────────────────────────
        conn.on('NewMessage', (msg: ChatMessage) => {
            store.getState().addMessage(msg);
            // Notify HR with sound when a new inbound message arrives
            if (msg.direction === 'Inbound') {
                try { new Audio('/sounds/notification.mp3').play().catch(() => { }); } catch { /* ignore */ }
            }
        });

        conn.on('MessageStatus', (data: { wabaMessageId: string; status: MessageStatus }) => {
            store.getState().updateMessageStatus(data.wabaMessageId, data.status);
        });

        conn.on('ModeChanged', (data: { profileId: string; mode: ConversationMode }) => {
            store.getState().updateProfileMode(data.profileId, data.mode);
        });

        conn.onreconnecting(() => {
            console.debug('[HunterHub] Reconnecting...');
            store.getState().setConnected(false);
        });

        conn.onreconnected(async () => {
            console.debug('[HunterHub] Reconnected');
            store.getState().setConnected(true);
            // Re-join groups after reconnect
            if (taskIdRef.current) {
                await conn.invoke('JoinTaskGroup', taskIdRef.current).catch(() => { });
            }
        });

        conn.onclose(() => {
            console.debug('[HunterHub] Disconnected');
            store.getState().setConnected(false);
        });

        // ─── Connect ─────────────────────────────────────────────
        if (!connectionPromise) {
            connectionPromise = conn.start().then(() => {
                console.debug('[HunterHub] Connected');
                store.getState().setConnected(true);
            }).catch(err => {
                console.error('[HunterHub] Connection failed:', err);
                connectionPromise = null;
            });
        }

        return () => {
            conn.off('NewMessage');
            conn.off('MessageStatus');
            conn.off('ModeChanged');
        };
    }, []);

    // Join/leave task group when taskId changes
    useEffect(() => {
        if (!taskId) return;
        const conn = getOrCreateConnection();
        if (conn.state !== signalR.HubConnectionState.Connected) return;

        conn.invoke('JoinTaskGroup', taskId).catch(() => { });

        return () => {
            conn.invoke('LeaveTaskGroup', taskId).catch(() => { });
        };
    }, [taskId]);

    // Join/leave profile group when selectedProfileId changes
    const selectedProfileId = useHunterChatStore(s => s.selectedProfileId);
    useEffect(() => {
        if (!selectedProfileId) return;
        const conn = getOrCreateConnection();
        if (conn.state !== signalR.HubConnectionState.Connected) return;

        conn.invoke('JoinProfileChat', selectedProfileId).catch(() => { });

        return () => {
            conn.invoke('LeaveProfileChat', selectedProfileId).catch(() => { });
        };
    }, [selectedProfileId]);
}

/** 
 * Hook to disconnect Hunter SignalR on unmount (call in layout).
 */
export function useHunterSignalRCleanup() {
    useEffect(() => {
        return () => {
            if (connection) {
                connection.stop();
                connection = null;
                connectionPromise = null;
            }
        };
    }, []);
}
