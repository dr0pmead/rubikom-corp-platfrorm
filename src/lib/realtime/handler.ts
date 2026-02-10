import { registry } from './registry';
import type { EventDescriptor } from "./registry";
import { usePresenceStore } from './store';

export interface RealtimeMessage {
    type: string;
    payload?: unknown;
    meta?: {
        entityId?: string;
        version?: number;
        ts?: number;
    };
}

type SystemEventsPayload = { events: EventDescriptor[] };
type SystemEventsUpdatedPayload = { added: EventDescriptor[]; removed: string[] };

export function handleRealtimeMessage(message: RealtimeMessage) {
    const { type, payload } = message;

    // 1. System Events (Hardcoded or Bootstrapped)
    if (type === 'system.events') {
        if (isSystemEventsPayload(payload)) {
            registry.load(payload.events);
        }
        return;
    }
    if (type === 'system.events.updated') {
        if (isSystemEventsUpdatedPayload(payload)) {
            registry.update(payload.added, payload.removed);
        }
        return;
    }

    // 2. Registry Lookup
    const descriptor = registry.get(type);
    if (!descriptor) {
        if (message.type !== 'system.ping') {
            console.debug('[Realtime] Unknown event ignored:', type);
        }
        return;
    }

    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rplus:event', { detail: { type, payload } }));
    }

    // 3. Execution by Category
    switch (descriptor.category) {
        case 'invalidation':
            handleInvalidation(descriptor, payload);
            break;
        case 'notification':
            handleNotification(descriptor, payload);
            break;
        case 'presence':
            handlePresence(descriptor, payload);
            break;
        case 'system':
            // handled above mostly
            break;
    }
}

function handlePresence(descriptor: EventDescriptor, payload: unknown) {
    const store = usePresenceStore.getState();
    const type = descriptor.key; // e.g. 'user.connected' mapped from registry

    // CASE 1: Snapshot (e.g. initial list)
    if (type === 'presence.snapshot' || type === 'system.presence.snapshot') {
        const p = payload as { userIds: string[] };
        if (Array.isArray(p.userIds)) {
            store.setSnapshot(p.userIds);
            console.debug('[Realtime] Presence Snapshot:', p.userIds.length, 'users');
        }
        return;
    }

    // CASE 2: Single User Event
    const p = payload as { userId: string };
    if (!p?.userId) return;

    if (type === 'presence.join' || type === 'user.connected') {
        store.setOnline(p.userId);
    } else if (type === 'presence.leave' || type === 'user.disconnected') {
        store.setOffline(p.userId);
    }
}

function handleInvalidation(descriptor: EventDescriptor, payload: unknown) {
    console.debug('[Realtime] Invalidation Signal:', descriptor.target, payload);
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rplus:invalidate', { detail: { target: descriptor.target } }));
    }
}

function handleNotification(descriptor: EventDescriptor, payload: unknown) {
    void descriptor;
    const text = getPayloadText(payload) || 'Notification';
    console.debug('[Realtime] Notification:', text);
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rplus:notify', { detail: { text, type: getPayloadType(payload) } }));
    }
}

function isSystemEventsPayload(payload: unknown): payload is SystemEventsPayload {
    if (!payload || typeof payload !== "object") return false;
    const events = (payload as { events?: unknown }).events;
    return Array.isArray(events);
}

function isSystemEventsUpdatedPayload(payload: unknown): payload is SystemEventsUpdatedPayload {
    if (!payload || typeof payload !== "object") return false;
    const added = (payload as { added?: unknown }).added;
    const removed = (payload as { removed?: unknown }).removed;
    return Array.isArray(added) && Array.isArray(removed);
}

function getPayloadText(payload: unknown): string | undefined {
    if (!payload || typeof payload !== "object") return undefined;
    const obj = payload as { message?: unknown; text?: unknown };
    if (typeof obj.message === "string") return obj.message;
    if (typeof obj.text === "string") return obj.text;
    return undefined;
}

function getPayloadType(payload: unknown): string | undefined {
    if (!payload || typeof payload !== "object") return undefined;
    const obj = payload as { type?: unknown };
    return typeof obj.type === "string" ? obj.type : undefined;
}
