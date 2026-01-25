"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
    src?: string;
    alt?: string;
    fallback?: string;
    size?: "xs" | "sm" | "md" | "lg";
}

const sizeClasses = {
    xs: "h-5 w-5 text-[10px]",
    sm: "h-6 w-6 text-xs",
    md: "h-8 w-8 text-sm",
    lg: "h-10 w-10 text-base",
};

export function Avatar({
    src,
    alt,
    fallback,
    size = "sm",
    className,
    ...props
}: AvatarProps) {
    const [imageError, setImageError] = React.useState(false);

    const initials = React.useMemo(() => {
        if (fallback) {
            return fallback
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2);
        }
        return alt
            ?.split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2) || "?";
    }, [fallback, alt]);

    return (
        <div
            className={cn(
                "relative inline-flex items-center justify-center rounded-full bg-muted overflow-hidden shrink-0",
                sizeClasses[size],
                className
            )}
            {...props}
        >
            {src && !imageError ? (
                <img
                    src={src}
                    alt={alt || "Avatar"}
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover"
                />
            ) : (
                <span className="font-medium text-muted-foreground">{initials}</span>
            )}
        </div>
    );
}
