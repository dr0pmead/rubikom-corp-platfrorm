'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { I18N } from '@gravity-ui/i18n';
import { i18n as globalI18n, configureI18n } from '@/lib/i18n';
import { DEFAULT_LANG, isSupportedLang } from '@/lib/i18n/config';

// Create a Context that holds the I18N instance
// We use a simple ref-like structure or just the instance itself, but passing state triggers re-renders.
const I18nContext = createContext<I18N>(globalI18n);

interface I18nProviderProps {
    children: ReactNode;
    lang?: string;
}

export function I18nProvider({ children, lang }: I18nProviderProps) {
    const [currentI18n, setCurrentI18n] = useState(globalI18n);

    useEffect(() => {
        if (lang && isSupportedLang(lang)) {
            configureI18n(lang);
            // Trigger re-render by creating a shallow copy or just setting state if we tracked lang separately
            // Since I18N is mutable, we need to force update or expose lang
            // Best practice: rely on the global instance mutating, but trigger a state update to notify consumers.
            setCurrentI18n(Object.create(globalI18n));
        } else {
            configureI18n(DEFAULT_LANG);
            setCurrentI18n(Object.create(globalI18n));
        }
    }, [lang]);

    return (
        <I18nContext.Provider value={globalI18n}>
            {children}
        </I18nContext.Provider>
    );
}

// Custom Hook to mimic @gravity-ui/i18n/react behavior
export function useTranslation() {
    const i18nInstance = useContext(I18nContext);
    // Force re-render when language changes
    // In a real implementation we'd subscribe to i18n events if available, or rely on the Provider to trigger updates.
    // For now, simple context consumption is enough if Provider controls the key.

    return {
        i18n: i18nInstance,
        // Helper specifically for text, binding this
        text: (keyset: string, key: string, params?: Record<string, any>) => i18nInstance.i18n(keyset, key, params)
    };
}
