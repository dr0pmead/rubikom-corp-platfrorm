"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Users,
    ShieldCheck,
    Wallet,
    CreditCard,
    Settings,
    LogOut,
    ChevronLeft,
    ChevronRight,
    Menu
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
    collapsed?: boolean;
}
const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/users", label: "Users", icon: Users },
    { href: "/security", label: "Security (Guard)", icon: ShieldCheck },
    { href: "/loyalty", label: "Loyalty", icon: Wallet },
    { href: "/transactions", label: "Transactions", icon: CreditCard },
    { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ className, collapsed: initialCollapsed = false }: SidebarProps) {
    const [collapsed, setCollapsed] = React.useState(initialCollapsed);
    const pathname = usePathname();

    return (
        <div
            className={cn(
                "relative flex flex-col border-r bg-card transition-all duration-300 ease-in-out",
                collapsed ? "w-16" : "w-64",
                className
            )}
        >
            <div className="flex h-16 items-center border-b px-4">
                {!collapsed && (
                    <span className="text-xl font-bold tracking-tight text-primary">RPlus Admin</span>
                )}
                <Button
                    variant="ghost"
                    size="icon"
                    className={cn("ml-auto", collapsed && "mx-auto")}
                    onClick={() => setCollapsed(!collapsed)}
                >
                    {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </Button>
            </div>

            <nav className="flex-1 space-y-1 p-2">
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "group flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                                collapsed && "justify-center px-2"
                            )}
                            title={collapsed ? item.label : undefined}
                        >
                            <item.icon className={cn("h-5 w-5 shrink-0", !collapsed && "mr-3")} />
                            {!collapsed && <span>{item.label}</span>}
                            {isActive && !collapsed && (
                                <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                            )}
                        </Link>
                    );
                })}
            </nav>

            <div className="border-t p-2">
                <Button
                    variant="ghost"
                    className={cn(
                        "w-full justify-start text-muted-foreground hover:text-destructive",
                        collapsed && "justify-center px-2"
                    )}
                >
                    <LogOut className={cn("h-5 w-5 shrink-0", !collapsed && "mr-3")} />
                    {!collapsed && <span>Logout</span>}
                </Button>
            </div>
        </div>
    );
}
