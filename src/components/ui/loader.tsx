"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type LoaderSize = "xs" | "sm" | "md" | "lg" | "xl";
type LoaderVariant = "spinner" | "dots";

interface LoaderProps {
    size?: LoaderSize;
    variant?: LoaderVariant;
    className?: string;
    color?: "primary" | "white" | "muted";
}

const sizeConfig = {
    xs: { container: "h-3 w-3", dot: "h-1 w-1" },
    sm: { container: "h-4 w-4", dot: "h-1.5 w-1.5" },
    md: { container: "h-6 w-6", dot: "h-2 w-2" },
    lg: { container: "h-8 w-8", dot: "h-2.5 w-2.5" },
    xl: { container: "h-12 w-12", dot: "h-3 w-3" },
};

const colorConfig = {
    primary: "border-brand-red",
    white: "border-white",
    muted: "border-muted-foreground",
};

const dotColorConfig = {
    primary: "bg-brand-red",
    white: "bg-white",
    muted: "bg-muted-foreground",
};

export function Loader({
    size = "md",
    variant = "spinner",
    className,
    color = "primary",
}: LoaderProps) {
    const config = sizeConfig[size];

    if (variant === "spinner") {
        const strokeColor = color === "primary" ? "#E31E24" :
            color === "white" ? "#FFFFFF" :
                "rgb(156, 163, 175)";

        return (
            <div className={cn(config.container, "relative", className)}>
                <svg className="w-full h-full" viewBox="0 0 50 50">
                    <motion.circle
                        cx="25"
                        cy="25"
                        r="20"
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="3"
                        strokeLinecap="round"
                        initial={{
                            strokeDasharray: "1, 150",
                            strokeDashoffset: 0,
                            rotate: 0,
                        }}
                        animate={{
                            strokeDasharray: ["1, 150", "90, 150", "90, 150"],
                            strokeDashoffset: [0, -35, -124],
                            rotate: 360,
                        }}
                        transition={{
                            strokeDasharray: {
                                duration: 1.5,
                                repeat: Infinity,
                                ease: "easeInOut",
                            },
                            strokeDashoffset: {
                                duration: 1.5,
                                repeat: Infinity,
                                ease: "easeInOut",
                            },
                            rotate: {
                                duration: 2,
                                repeat: Infinity,
                                ease: "linear",
                            },
                        }}
                    />
                </svg>
            </div>
        );
    }

    if (variant === "dots") {
        return (
            <div className={cn("flex items-center gap-1", className)}>
                {[0, 1, 2].map((i) => (
                    <motion.div
                        key={i}
                        className={cn(config.dot, "rounded-full", dotColorConfig[color])}
                        animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.5, 1, 0.5],
                        }}
                        transition={{
                            duration: 0.8,
                            repeat: Infinity,
                            delay: i * 0.15,
                            ease: "easeInOut",
                        }}
                    />
                ))}
            </div>
        );
    }

    return null;
}

// Full-screen overlay loader for page transitions
interface FullScreenLoaderProps {
    isLoading: boolean;
    text?: string;
}

export function FullScreenLoader({ isLoading, text }: FullScreenLoaderProps) {
    if (!isLoading) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
        >
            <div className="flex flex-col items-center gap-4">
                <Loader size="xl" variant="spinner" />
                {text && (
                    <p className="text-sm font-medium text-muted-foreground">{text}</p>
                )}
            </div>
        </motion.div>
    );
}
