import { apiFetch, apiJson } from "@/lib/api/http";
import type { HrCustomFieldDefinition, HrCustomFieldDefinitionInput, HrCustomFieldsResponse, UpsertHrCustomFieldValueItem } from "./types";

export async function getHrCustomFieldDefinitions(): Promise<HrCustomFieldDefinition[]> {
    return await apiJson<HrCustomFieldDefinition[]>("/api/hr/fields");
}

export async function createHrCustomField(
    payload: HrCustomFieldDefinitionInput,
): Promise<{ ok: true; field: HrCustomFieldDefinition } | { ok: false; status: number; error: string }> {
    const res = await apiFetch("/api/hr/fields", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (res.ok) {
        const field = (await res.json()) as HrCustomFieldDefinition;
        return { ok: true, field };
    }

    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function updateHrCustomField(
    id: string,
    payload: Partial<HrCustomFieldDefinitionInput>,
): Promise<{ ok: true; field: HrCustomFieldDefinition } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(`/api/hr/fields/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (res.ok) {
        const field = (await res.json()) as HrCustomFieldDefinition;
        return { ok: true, field };
    }

    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function deleteHrCustomField(id: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(`/api/hr/fields/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) return { ok: true };
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function getHrUserCustomFields(userId: string): Promise<HrCustomFieldsResponse> {
    return await apiJson<HrCustomFieldsResponse>(`/api/hr/users/${encodeURIComponent(userId)}/fields`);
}

export async function upsertHrUserCustomFields(
    userId: string,
    items: UpsertHrCustomFieldValueItem[],
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await apiFetch(`/api/hr/users/${encodeURIComponent(userId)}/fields`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
    });

    if (res.ok) return { ok: true };
    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}
