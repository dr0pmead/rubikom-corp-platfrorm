"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { GravityProvider } from "@/components/providers/gravity-provider";
import { HeroUIProvider } from "@heroui/react";

export function Provider(props: { children: React.ReactNode }) {
    return (
        <NextThemesProvider attribute="class" defaultTheme="dark" disableTransitionOnChange>
            <HeroUIProvider>
                <GravityProvider>
                    {props.children}
                </GravityProvider>
            </HeroUIProvider>
        </NextThemesProvider>
    );
}
