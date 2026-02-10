"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { GravityProvider } from "@/components/providers/gravity-provider";

export function Provider(props: { children: React.ReactNode }) {
    return (
        <NextThemesProvider attribute="class" defaultTheme="dark" disableTransitionOnChange>
            <GravityProvider>
                {props.children}
            </GravityProvider>
        </NextThemesProvider>
    );
}
