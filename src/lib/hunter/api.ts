import { apiFetch, apiJson } from '@/lib/api/http';
import type { ChatMessage, ChatProfile, ConversationMode } from './store';

const BASE = '/api/hunter';  // Routed through Gateway proxy (same convention as /api/hr, /api/loyalty, etc.)

// ─── Chat API ──────────────────────────────────────────────────────────

/** Fetch chat history for a profile. */
export async function fetchChatMessages(profileId: string): Promise<ChatMessage[]> {
    return apiJson<ChatMessage[]>(`${BASE}/profiles/${profileId}/chat`);
}

/** Send manual message as HR. */
export async function sendManualMessage(
    profileId: string,
    message: string
): Promise<{ messageId: string; wabaMessageId: string }> {
    return apiJson(`${BASE}/webhook/whatsapp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, message }),
    });
}

/** Switch conversation mode (AI_AUTO ↔ HUMAN_MANUAL). */
export async function switchConversationMode(
    profileId: string,
    mode: ConversationMode
): Promise<{ profileId: string; mode: ConversationMode }> {
    return apiJson(`${BASE}/profiles/${profileId}/mode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
    });
}

// ─── Task/Profile API ──────────────────────────────────────────────────

/** Placeholder — profiles with chat data will come from gRPC via gateway. */
export async function fetchTaskProfiles(taskId: string): Promise<ChatProfile[]> {
    // TODO: Wire to actual gateway endpoint when available
    // For now, return empty — profiles are populated via gRPC + gateway
    return [];
}
