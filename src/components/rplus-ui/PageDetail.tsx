"use client";

import { useRouter } from "next/navigation";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Loader } from "@/components/ui/loader";
import { ReactNode } from "react";
import { cn } from "@/lib/utils"; // Added this

interface PageDetailProps {
    title: string;
    isLoading?: boolean;
    breadcrumbs?: { text: string; action?: () => void; current?: boolean }[];
    children: ReactNode;
    actions?: ReactNode;
    badge?: ReactNode;
    activePath?: string; // Optional path to return to, if not using history back
    onBack?: () => void;
    className?: string;
    noPadding?: boolean;
    variant?: "card" | "transparent";
}

export function PageDetail({
    title,
    isLoading,
    breadcrumbs = [],
    children,
    actions,
    badge,
    onBack,
    className,
    noPadding,
    variant,
}: PageDetailProps) {
    const router = useRouter();

    // If onBack is not provided, we can default to router.back() or nothing
    // But usually caller knows better where to go (e.g. parent list)

    return (
        <PageShell
            title={title}
            actions={actions}
            badge={badge}
            className={className}
            noPadding={noPadding}
            onBack={onBack}
            variant={variant}
            breadcrumbs={
                breadcrumbs.length > 0 ? (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground/80 font-medium">
                        {breadcrumbs.map((item, index) => {
                            const isLast = index === breadcrumbs.length - 1;
                            return (
                                <div key={index} className="flex items-center gap-1.5">
                                    <span
                                        onClick={item.action && !isLast ? item.action : undefined}
                                        className={cn(
                                            "transition-colors",
                                            item.action && !isLast ? "hover:text-foreground cursor-pointer" : "",
                                            item.current || isLast ? "text-foreground" : ""
                                        )}
                                    >
                                        {item.text}
                                    </span>
                                    {!isLast && <span className="text-muted-foreground/40">/</span>}
                                </div>
                            );
                        })}
                    </div>
                ) : null
            }
        >
            {isLoading ? (
                <div className="flex h-full w-full items-center justify-center min-h-[400px]">
                    <Loader size="xl" />
                </div>
            ) : (
                children
            )}
        </PageShell>
    );
}
