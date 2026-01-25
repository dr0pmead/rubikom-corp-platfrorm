"use client";

import React from 'react';
import { ThemeProvider } from '@gravity-ui/uikit';
import { useTheme } from "next-themes";
import '@gravity-ui/uikit/styles/fonts.css';
import '@gravity-ui/uikit/styles/styles.css';

export function GravityProvider({ children }: { children: React.ReactNode }) {
    // Correctly resolve the effective theme
    const { theme, systemTheme } = useTheme();
    const [mounted, setMounted] = React.useState(false);

    React.useEffect(() => {
        setMounted(true);
    }, []);

    const effectiveTheme = theme === 'system' ? systemTheme : theme;
    const gravityTheme = effectiveTheme === 'dark' ? 'dark' : 'light';

    if (!mounted) {
        return <>{children}</>;
    }

    return (
        <ThemeProvider theme={gravityTheme}>
            {children}
        </ThemeProvider>
    );
}
