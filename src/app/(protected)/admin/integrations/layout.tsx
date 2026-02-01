"use client";

import { IntegrationsProvider } from "./context/IntegrationsContext";

export default function IntegrationsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <IntegrationsProvider>
            {children}
        </IntegrationsProvider>
    );
}
