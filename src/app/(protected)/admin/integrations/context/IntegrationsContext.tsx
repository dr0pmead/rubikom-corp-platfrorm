"use client";

import { createContext, useContext, useCallback, useEffect, useRef, useState, ReactNode } from "react";
import {
    createIntegrationApiKey,
    createIntegrationPartner,
    deleteIntegrationPartner,
    getIntegrationPartners,
    updateIntegrationPartner,
} from "@/lib/integration/api";
import type { IntegrationAccessLevel, IntegrationItem } from "../models/integration.types";

// --- Helper Functions (Copied from hook) ---
function formatUpdatedAt(value?: string): string {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "short" }).format(date);
}

function mapPartnerToIntegration(partner: {
    id: string;
    name: string;
    description?: string | null;
    accessLevel?: IntegrationAccessLevel;
    isActive?: boolean;
    isDiscountPartner?: boolean;
    discountPartner?: number | null;
    profileFields?: string[];
    metadata?: Record<string, any>;
    createdAt?: string;
    apiKeyCount?: number;
}): IntegrationItem {
    const accessLevel: IntegrationAccessLevel = partner.accessLevel ?? "limited";
    const isSystem = accessLevel === "system";

    return {
        id: partner.id,
        title: partner.name,
        description: partner.description ?? undefined,
        category: isSystem ? "system" : partner.isDiscountPartner ? "crm" : "partners",
        source: isSystem ? "system" : "manual",
        accessLevel,
        isDiscountPartner: partner.isDiscountPartner ?? false,
        discountPartner: partner.discountPartner ?? null,
        isActive: partner.isActive ?? true,
        profileFields: partner.profileFields ?? [],
        metadata: partner.metadata ?? {},
        provider: isSystem ? "Сервис" : "Партнер",
        entity: isSystem ? "Системные данные" : "Интеграция",
        updatedAt: formatUpdatedAt(partner.createdAt),
        status: partner.isActive === false ? "paused" : "ok",
        apiKeyCount: partner.apiKeyCount ?? 0,
    };
}

export interface CreateIntegrationPayload {
    name: string;
    description?: string;
    environment: "Live" | "Test";
    isDiscountPartner?: boolean;
    discountPartner?: number | null;
    accessLevel?: IntegrationAccessLevel;
    createKey?: boolean;
}

export interface CreateIntegrationResult {
    ok: boolean;
    error?: string;
    id?: string;
    key?: string;
    secret?: string;
}

interface IntegrationsContextType {
    integrations: IntegrationItem[];
    isLoading: boolean;
    error: string | null;
    reload: () => Promise<void>;
    createIntegration: (payload: CreateIntegrationPayload) => Promise<CreateIntegrationResult>;
    setIntegrationActive: (id: string, isActive: boolean) => Promise<{ ok: boolean; error?: string }>;
    removeIntegration: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

const IntegrationsContext = createContext<IntegrationsContextType | null>(null);

export function useIntegrationsContext() {
    const context = useContext(IntegrationsContext);
    if (!context) {
        throw new Error("useIntegrationsContext must be used within an IntegrationsProvider");
    }
    return context;
}

export function IntegrationsProvider({ children }: { children: ReactNode }) {
    const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    // Cache check to avoid double fetch if provider re-mounts or similar, 
    // though provider usually mounts once per layout.
    const loadedRef = useRef(false);

    const reload = useCallback(async () => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setIsLoading(true);
        setError(null);

        try {
            const res = await getIntegrationPartners();
            const items = (res.items ?? []).map(mapPartnerToIntegration);
            setIntegrations(items);
            loadedRef.current = true;
        } catch (e: unknown) {
            if (e instanceof Error && e.name === "AbortError") return;
            setError(e instanceof Error ? e.message : "Не удалось загрузить интеграции");
            setIntegrations([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const createIntegration = useCallback(async (payload: CreateIntegrationPayload): Promise<CreateIntegrationResult> => {
        const result = await createIntegrationPartner({
            name: payload.name,
            description: payload.description,
            isDiscountPartner: payload.isDiscountPartner ?? false,
            discountPartner: payload.discountPartner ?? null,
            accessLevel: payload.accessLevel ?? "limited",
        });

        if (!result.ok) {
            return { ok: false, error: result.error };
        }

        let keyValue: string | undefined;
        let secretValue: string | undefined;

        if (payload.createKey !== false) {
            if (!result.id) {
                return { ok: false, error: "Не удалось получить идентификатор партнера" };
            }

            const keyRes = await createIntegrationApiKey({
                partnerId: result.id,
                environment: payload.environment ?? "Live",
            });

            if (!keyRes.ok) {
                const message =
                    keyRes.error === "key_already_exists"
                        ? "Ключ уже существует для этой интеграции"
                        : keyRes.error;
                return { ok: false, error: message };
            }

            keyValue = keyRes.data.key;
            secretValue = keyRes.data.secret;
        }

        await reload();
        return { ok: true, id: result.id, key: keyValue, secret: secretValue };
    }, [reload]);

    const setIntegrationActive = useCallback(async (id: string, isActive: boolean) => {
        // Optimistic update
        setIntegrations((prev) =>
            prev.map((item) => (item.id === id ? { ...item, isActive, status: isActive ? "ok" : "paused" } : item))
        );

        const result = await updateIntegrationPartner(id, { isActive });
        if (!result.ok) {
            // Revert on failure
            setIntegrations((prev) =>
                prev.map((item) => (item.id === id ? { ...item, isActive: !isActive, status: !isActive ? "ok" : "paused" } : item))
            );
            return { ok: false, error: result.error };
        }
        return { ok: true };
    }, []);

    const removeIntegration = useCallback(async (id: string) => {
        const result = await deleteIntegrationPartner(id);
        if (!result.ok) {
            return { ok: false, error: result.error };
        }
        await reload();
        return { ok: true };
    }, [reload]);

    useEffect(() => {
        if (!loadedRef.current) {
            void reload();
        }
        return () => abortRef.current?.abort();
    }, [reload]);

    return (
        <IntegrationsContext.Provider
            value={{
                integrations,
                isLoading,
                error,
                reload,
                createIntegration,
                setIntegrationActive,
                removeIntegration,
            }}
        >
            {children}
        </IntegrationsContext.Provider>
    );
}
