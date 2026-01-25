import { registry } from './registry';
import type { EventDescriptor } from "./registry";
// import { toast } from 'sonner';
// If sonner not present, I'll check list_dir output.
// For now, I will use a safe approach: simple console or generic toast if I can find import.
// I'll assume standard 'sonner' or 'use-toast' pattern. 
// "Realtime is a signal... invalidation... notification"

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

    // 3. Execution by Category
    switch (descriptor.category) {
        case 'invalidation':
            handleInvalidation(descriptor, payload);
            break;
        case 'notification':
            handleNotification(descriptor, payload);
            break;
        case 'presence':
            // TODO: Implement presence store update
            break;
        case 'system':
            // handled above mostly
            break;
    }
}

function handleInvalidation(descriptor: EventDescriptor, payload: unknown) {
    // In a real app, we might use QueryClient.invalidateQueries(key)
    // For now, simple router refresh or log
    console.log('[Realtime] Invalidation Signal:', descriptor.target, payload);

    // Example: Trigger Next.js Router Refresh if target is 'router'
    // Note: Can't easily access Router from non-component file unless we use a global event bus or pass it in.
    // Ideally RealtimeProvider passes a callback to the Client.
    // For this implementation, we will dispatch a DOM event that components can listen to.
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rplus:invalidate', { detail: { target: descriptor.target } }));
    }
}

function handleNotification(descriptor: EventDescriptor, payload: unknown) {
    void descriptor;
    const text = getPayloadText(payload) || 'Notification';
    // Use window dispatch or direct import if library allows (sonner usually allows direct import)
    // trying safe console for now, will upgrade once I check UI lib
    console.log('[Realtime] Notification:', text);
    if (typeof window !== 'undefined') {
        // Example dispatch for UI to catch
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
