export type EventCategory = 'system' | 'invalidation' | 'notification' | 'presence';

export interface EventDescriptor {
    type: string;
    category: EventCategory;
    action?: 'invalidate' | 'refresh' | 'notify';
    target?: string;
    version: number;
}

export class EventRegistry {
    private events = new Map<string, EventDescriptor>();

    constructor() { }

    /**
     * Replaces the entire registry with a new list of events.
     */
    public load(events: EventDescriptor[]) {
        this.events.clear();
        events.forEach(e => this.events.set(e.type, e));
        console.debug('[Realtime] Registry loaded:', this.events.size, 'events');
    }

    /**
     * Updates the registry by adding new events and removing obsolete ones.
     */
    public update(added: EventDescriptor[], removed: string[]) {
        added.forEach(e => this.events.set(e.type, e));
        removed.forEach(type => this.events.delete(type));
        console.debug('[Realtime] Registry updated:', added.length, 'added,', removed.length, 'removed');
    }

    /**
     * Retrieves a descriptor for a given event type.
     */
    public get(type: string): EventDescriptor | undefined {
        return this.events.get(type);
    }

    public getAll(): EventDescriptor[] {
        return Array.from(this.events.values());
    }

    public clear() {
        this.events.clear();
    }
}

export const registry = new EventRegistry();
