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

function parseContentDispositionFilename(header: string | null): string | null {
    if (!header) return null;

    const utfMatch = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
    if (utfMatch?.[1]) {
        try {
            return decodeURIComponent(utfMatch[1]);
        } catch {
            return utfMatch[1];
        }
    }

    const asciiMatch = header.match(/filename\s*=\s*\"?([^\";]+)\"?/i);
    return asciiMatch?.[1] ?? null;
}

export async function fetchHrFileBlob(
    userId: string,
    fileId: string,
    signal?: AbortSignal,
): Promise<
    | { ok: true; blob: Blob; filename: string | null; contentType: string }
    | { ok: false; status: number; error: string }
> {
    const res = await apiFetch(
        `/api/hr/profiles/${encodeURIComponent(userId)}/files/${encodeURIComponent(fileId)}`,
        { method: "GET", signal },
        true,
    );

    if (!res.ok) {
        const error = ((await res.json().catch(() => ({}))) as { error?: string })?.error ?? `Request failed (${res.status})`;
        return { ok: false, status: res.status, error };
    }

    const blob = await res.blob();
    const filename = parseContentDispositionFilename(res.headers.get("content-disposition"));
    const contentType = res.headers.get("content-type") || "application/octet-stream";
    return { ok: true, blob, filename, contentType };
}

export async function downloadHrFile(
    userId: string,
    fileId: string,
    fallbackName = "document",
    signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await fetchHrFileBlob(userId, fileId, signal);
    if (!res.ok) return res;

    const url = URL.createObjectURL(res.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.filename || fallbackName;
    a.rel = "noreferrer";
    a.click();
    URL.revokeObjectURL(url);

    return { ok: true };
}

export async function openHrFile(
    userId: string,
    fileId: string,
    signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const res = await fetchHrFileBlob(userId, fileId, signal);
    if (!res.ok) return res;

    const url = URL.createObjectURL(res.blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);

    return { ok: true };
}
