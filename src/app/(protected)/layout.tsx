import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { requireSession } from "@/lib/auth/server";
import { ROUTES } from "@/lib/routes";
import { RealtimeProvider } from "@/components/providers/realtime-provider";
import { AppShell } from "@/components/layout/app-shell";
import { AuthBootstrap } from "@/components/auth/AuthBootstrap";

export default async function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await requireSession();

    if (!session.authenticated) {
        redirect(ROUTES.login);
    }

    const cookieStore = await cookies();
    const defaultCollapsed = cookieStore.get("sidebar-collapsed")?.value === "true";

    let defaultExpandedGroups = ["hr", "admin"];
    const expandedGroupsCookie = cookieStore.get("sidebar-expanded-groups");
    if (expandedGroupsCookie?.value) {
        try {
            defaultExpandedGroups = JSON.parse(expandedGroupsCookie.value);
        } catch {
            defaultExpandedGroups = ["hr", "admin"];
        }
    }

    return (
        <AppShell
            defaultCollapsed={defaultCollapsed}
            defaultExpandedGroups={defaultExpandedGroups}
        >
            <AuthBootstrap />
            <RealtimeProvider />
            {children}
        </AppShell>
    );
}
