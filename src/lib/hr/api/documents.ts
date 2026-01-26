import { apiFetch } from "@/lib/api/http";
import type { CreateEmployeeDocumentRequest } from "./types";

export async function addEmployeeDocument(
    userId: string,
    request: CreateEmployeeDocumentRequest,
    signal?: AbortSignal,
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(
        `/api/hr/profiles/${encodeURIComponent(userId)}/documents`,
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

export async function updateEmployeeDocument(
    documentId: string,
    patch: Partial<CreateEmployeeDocumentRequest>,
    signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(
        `/api/hr/documents/${encodeURIComponent(documentId)}`,
        { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch), signal },
        true,
    );
    if (res.ok) return { ok: true };
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function deleteEmployeeDocument(
    documentId: string,
    signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(`/api/hr/documents/${encodeURIComponent(documentId)}`, { method: "DELETE", signal }, true);
    if (res.ok) return { ok: true };
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}
