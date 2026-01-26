import { apiFetch } from "@/lib/api/http";
import type { CreateFamilyMemberRequest, CreateFamilyMemberDocumentRequest } from "./types";

export async function addFamilyMember(
    userId: string,
    request: CreateFamilyMemberRequest,
    signal?: AbortSignal,
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(
        `/api/hr/profiles/${encodeURIComponent(userId)}/family`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request), signal },
        true,
    );
    if (res.ok) {
        const json = (await res.json()) as { id: string };
        return { ok: true, id: json.id };
    }
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function updateFamilyMember(
    familyMemberId: string,
    patch: Partial<CreateFamilyMemberRequest>,
    signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(
        `/api/hr/family/${encodeURIComponent(familyMemberId)}`,
        { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch), signal },
        true,
    );
    if (res.ok) return { ok: true };
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function deleteFamilyMember(
    familyMemberId: string,
    signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(`/api/hr/family/${encodeURIComponent(familyMemberId)}`, { method: "DELETE", signal }, true);
    if (res.ok) return { ok: true };
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function addFamilyMemberDocument(
    familyMemberId: string,
    request: CreateFamilyMemberDocumentRequest,
    signal?: AbortSignal,
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(
        `/api/hr/family/${encodeURIComponent(familyMemberId)}/documents`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request), signal },
        true,
    );
    if (res.ok) {
        const json = (await res.json()) as { id: string };
        return { ok: true, id: json.id };
    }
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function deleteFamilyMemberDocument(
    documentId: string,
    signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(
        `/api/hr/family/documents/${encodeURIComponent(documentId)}`,
        { method: "DELETE", signal },
        true,
    );
    if (res.ok) return { ok: true };
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}
