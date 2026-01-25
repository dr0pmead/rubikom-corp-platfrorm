"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Info, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertType = "info" | "success" | "warning" | "error";

export interface AlertProps {
    type?: AlertType;
    title?: string;
    description?: string;
    closable?: boolean;
    onClose?: () => void;
    className?: string;
    children?: React.ReactNode;
}

const alertConfig = {
    info: {
        icon: Info,
        borderColor: "border-l-[var(--ui-color-accent-main-primary)]",
        bgColor: "bg-[var(--ui-color-accent-soft-blue-3)]",
        iconColor: "text-[var(--ui-color-accent-main-primary)]",
        titleColor: "text-[var(--ui-color-accent-main-primary)]",
    },
    success: {
        icon: CheckCircle2,
        borderColor: "border-l-[var(--ui-color-accent-main-success)]",
        bgColor: "bg-[var(--ui-color-accent-soft-green-3)]",
        iconColor: "text-[var(--ui-color-accent-main-success)]",
        titleColor: "text-[var(--ui-color-accent-main-success)]",
    },
    warning: {
        icon: AlertTriangle,
        borderColor: "border-l-[var(--ui-color-accent-main-warning)]",
        bgColor: "bg-[var(--ui-color-accent-soft-orange-3)]",
        iconColor: "text-[var(--ui-color-accent-main-warning)]",
        titleColor: "text-[var(--ui-color-accent-main-warning)]",
    },
    error: {
        icon: XCircle,
        borderColor: "border-l-[var(--ui-color-accent-main-alert)]",
        bgColor: "bg-[var(--ui-color-accent-soft-red-3)]",
        iconColor: "text-[var(--ui-color-accent-main-alert)]",
        titleColor: "text-[var(--ui-color-accent-main-alert)]",
    },
};

export function Alert({
    type = "info",
    title,
    description,
    closable = true,
    onClose,
    className,
    children,
}: AlertProps) {
    const [isVisible, setIsVisible] = React.useState(true);
    const config = alertConfig[type];
    const Icon = config.icon;

    const handleClose = () => {
        setIsVisible(false);
        setTimeout(() => {
            onClose?.();
        }, 200);
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, y: -10, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -10, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className={cn(
                        "relative overflow-hidden rounded-lg border-l-4",
                        config.borderColor,
                        config.bgColor,
                        "border border-border",
                        className
                    )}
                >
                    <div className="flex items-start gap-3 p-4">
                        {/* Icon */}
                        <Icon className={cn("h-5 w-5 shrink-0 mt-0.5", config.iconColor)} />

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                            {title && (
                                <h5 className={cn("text-sm font-semibold mb-1", config.titleColor)}>
                                    {title}
                                </h5>
                            )}
                            {description && (
                                <p className="text-sm text-muted-foreground">{description}</p>
                            )}
                            {children && <div className="mt-2">{children}</div>}
                        </div>

                        {/* Close button */}
                        {closable && (
                            <button
                                onClick={handleClose}
                                className="shrink-0 rounded-sm opacity-70 hover:opacity-100 transition-opacity"
                            >
                                <X className="h-4 w-4" />
                                <span className="sr-only">Закрыть</span>
                            </button>
                        )}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
