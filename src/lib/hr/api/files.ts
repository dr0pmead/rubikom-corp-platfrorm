import { apiFetch } from "@/lib/api/http";
import type { HrFileUploadResult } from "./types";

export async function uploadHrFile(
    userId: string,
    file: File,
    signal?: AbortSignal,
): Promise<{ ok: true; file: HrFileUploadResult } | { ok: false; status: number; error: string }> {
    const form = new FormData();
    form.append("file", file);

    const res = await apiFetch(
        `/api/hr/profiles/${encodeURIComponent(userId)}/files`,
        { method: "POST", body: form, signal },
        true,
    );

    if (res.ok) {
        const json = (await res.json()) as HrFileUploadResult;
        return { ok: true, file: json };
    }

    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export async function uploadHrProfilePhoto(
    userId: string,
    file: File,
    signal?: AbortSignal,
): Promise<{ ok: true; file: HrFileUploadResult } | { ok: false; status: number; error: string }> {
    const form = new FormData();
    form.append("file", file);

    const res = await apiFetch(
        `/api/hr/profiles/${encodeURIComponent(userId)}/photo`,
        { method: "POST", body: form, signal },
        true,
    );

    if (res.ok) {
        const json = (await res.json()) as HrFileUploadResult;
        return { ok: true, file: json };
    }

    const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, error };
}

export function getHrFileUrl(userId: string, fileId: string): string {
    return `/api/hr/profiles/${encodeURIComponent(userId)}/files/${encodeURIComponent(fileId)}`;
}
