import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { requireSession } from "@/lib/auth/server";
import { ROUTES } from "@/lib/routes";
import { RealtimeProvider } from "@/components/providers/realtime-provider";
import { DashboardTemplate } from "@/components/layout/dashboard-template";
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

    let defaultExpandedGroups = ['collaborative'];
    const expandedGroupsCookie = cookieStore.get("sidebar-expanded-groups");
    if (expandedGroupsCookie?.value) {
        try {
            defaultExpandedGroups = JSON.parse(expandedGroupsCookie.value);
        } catch (e) {
            // Fallback to default if parsing fails
        }
    }

    return (
        <DashboardTemplate
            defaultCollapsed={defaultCollapsed}
            defaultExpandedGroups={defaultExpandedGroups}
        >
            <AuthBootstrap />
            <RealtimeProvider />
            {children}
        </DashboardTemplate>
    );
}
