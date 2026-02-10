import { handleRealtimeMessage } from './handler';
import { getApiOriginFallback } from "@/lib/api/origin";

const RECONNECT_INTERVAL_BASE = 1000;
const MAX_RECONNECT_INTERVAL = 30000;
const DEFAULT_REALTIME_PATH = "/realtime";

export class RealtimeClient {
    private static instance: RealtimeClient;
    private ws: WebSocket | null = null;
    private reconnectTimer: NodeJS.Timeout | null = null;
    private retryCount = 0;
    private isPaused = false;

    private constructor() { }

    public static getInstance(): RealtimeClient {
        if (!RealtimeClient.instance) {
            RealtimeClient.instance = new RealtimeClient();
        }
        return RealtimeClient.instance;
    }

    public connect() {
        this.isPaused = false;
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        // No params, no headers (browser cookies used automatically)
        try {
            this.ws = new WebSocket(this.getRealtimeUrl());
        } catch (e) {
            console.error('[Realtime] Connection failed synchronously', e);
            this.scheduleReconnect();
            return;
        }

        this.ws.onopen = () => {
            console.debug('[Realtime] Connected');
            this.retryCount = 0;
        };

        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                handleRealtimeMessage(data);
            } catch {
                console.warn('[Realtime] Failed to parse message', event.data);
            }
        };

        this.ws.onclose = () => {
            console.debug('[Realtime] Disconnected');
            this.ws = null;
            this.scheduleReconnect();
        };

        this.ws.onerror = (err) => {
            // Error usually leads to close, so logic is in onclose.
            // We don't log error object aggressively to user console.
            console.debug('[Realtime] Error', err);
        };
    }

    public disconnect() {
        this.isPaused = true;
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        if (this.ws) {
            this.ws.onclose = null; // Prevent reconnect trigger
            this.ws.close();
            this.ws = null;
        }
    }

    private scheduleReconnect() {
        if (this.isPaused) return;

        const delay = Math.min(
            RECONNECT_INTERVAL_BASE * Math.pow(1.5, this.retryCount),
            MAX_RECONNECT_INTERVAL
        );

        this.retryCount++;
        console.debug(`[Realtime] Reconnecting in ${delay}ms...`);

        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
        }, delay);
    }

    private getRealtimeUrl(): string {
        const envUrl = process.env.NEXT_PUBLIC_REALTIME_URL;
        if (envUrl && envUrl.trim().length > 0) return envUrl;

        const apiOrigin = getApiOriginFallback();
        if (apiOrigin) {
            try {
                const url = new URL(apiOrigin);
                url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
                url.pathname = DEFAULT_REALTIME_PATH;
                url.search = "";
                url.hash = "";
                return url.toString();
            } catch {
                // ignore and fall back
            }
        }

        if (typeof window !== "undefined") {
            const protocol = window.location.protocol === "https:" ? "wss" : "ws";
            return `${protocol}://${window.location.host}${DEFAULT_REALTIME_PATH}`;
        }

        return `ws://localhost${DEFAULT_REALTIME_PATH}`;
    }
}

export const realtime = RealtimeClient.getInstance();
