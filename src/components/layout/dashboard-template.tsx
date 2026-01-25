'use client';

import { Sidebar } from './sidebar';

interface DashboardTemplateProps {
    children: React.ReactNode;
    defaultCollapsed?: boolean;
    defaultExpandedGroups?: string[];
}

export function DashboardTemplate({
    children,
    defaultCollapsed = false,
    defaultExpandedGroups = ['collaborative']
}: DashboardTemplateProps) {
    return (
        <div className="flex h-screen w-screen overflow-hidden bg-background">
            {/* Left Sidebar - Full Height with Padding */}
            <Sidebar
                defaultCollapsed={defaultCollapsed}
                defaultExpandedGroups={defaultExpandedGroups}
            />

            {/* Main Content Area */}
            <div className="flex-1 overflow-hidden">
                {children}
            </div>
        </div>
    );
}
