"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, Shield, X } from "lucide-react";
import { cn } from "@/lib/utils";

type VerificationState = "unchecked" | "verifying" | "verified" | "failed";
type VerificationMode = "manual" | "auto-success" | "auto-retry";

interface RobotCheckProps {
    onVerify?: (verified: boolean) => void;
    className?: string;
    mode?: VerificationMode;
    autoStart?: boolean;
}

export function RobotCheck({ onVerify, className, mode = "manual", autoStart = false }: RobotCheckProps) {
    const [state, setState] = React.useState<VerificationState>("unchecked");

    React.useEffect(() => {
        if (autoStart && state === "unchecked") {
            handleVerification();
        }
    }, [autoStart]);

    const handleVerification = () => {
        setState("verifying");

        if (mode === "auto-success") {
            setTimeout(() => {
                setState("verified");
                onVerify?.(true);
            }, 1500);
        } else if (mode === "auto-retry") {
            setTimeout(() => {
                setState("failed");
                onVerify?.(false);
                // After showing failed state, transition back to unchecked
                setTimeout(() => {
                    setState("unchecked");
                }, 2000);
            }, 1500);
        } else {
            setTimeout(() => {
                setState("verified");
                onVerify?.(true);
            }, 1500);
        }
    };

    const handleClick = () => {
        if (state !== "unchecked" && state !== "failed") return;
        handleVerification();
    };

    return (
        <motion.div
            className={cn(
                "relative w-full max-w-sm rounded-lg border border-border bg-surface px-4 py-2.5 transition-all cursor-pointer",
                state === "unchecked" && "hover:bg-[rgba(255,255,255,0.03)]",
                state === "failed" && "hover:bg-[rgba(255,255,255,0.03)]",
                (state === "verifying" || state === "verified") && "cursor-default",
                className
            )}
            onClick={handleClick}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
        >
            <div className="flex items-center gap-3">
                {/* Checkbox/Icon - Larger */}
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                    <AnimatePresence mode="wait">
                        {state === "unchecked" && (
                            <motion.div
                                key="checkbox"
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                transition={{
                                    duration: 0.2,
                                    ease: [0.4, 0, 0.2, 1]
                                }}
                                className="h-7 w-7 rounded border-2 border-border bg-transparent"
                            />
                        )}
                        {state === "verifying" && (
                            <motion.div
                                key="verifying"
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1, rotate: 360 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                transition={{
                                    scale: { duration: 0.2, ease: [0.4, 0, 0.2, 1] },
                                    opacity: { duration: 0.2, ease: [0.4, 0, 0.2, 1] },
                                    rotate: { duration: 1, repeat: Infinity, ease: "linear" }
                                }}
                            >
                                <Loader2 className="h-6 w-6 text-foreground" />
                            </motion.div>
                        )}
                        {state === "verified" && (
                            <motion.div
                                key="verified"
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{
                                    duration: 0.3,
                                    ease: [0.4, 0, 0.2, 1]
                                }}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-success"
                            >
                                <Check className="h-5 w-5 text-white" strokeWidth={3} />
                            </motion.div>
                        )}
                        {state === "failed" && (
                            <motion.div
                                key="failed"
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                transition={{
                                    duration: 0.25,
                                    ease: [0.4, 0, 0.2, 1]
                                }}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive"
                            >
                                <X className="h-5 w-5 text-white" strokeWidth={3} />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Text - Tighter spacing */}
                <div className="flex-1 min-w-0">
                    <motion.p
                        key={state}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3 }}
                        className="text-sm font-medium text-foreground leading-tight"
                    >
                        {state === "unchecked" && "Я не робот"}
                        {state === "verifying" && "Проверка..."}
                        {state === "verified" && "Проверка пройдена"}
                        {state === "failed" && "Попробуйте снова"}
                    </motion.p>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5"
                    >
                        <span>Security by RPlus</span>
                    </motion.div>
                </div>

                {/* Shield Icon - Right Side */}
                <motion.div
                    initial={{ opacity: 0.3 }}
                    animate={{ opacity: state === "verified" ? 0.5 : 0.3 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center justify-center"
                >
                    <Shield className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
                </motion.div>
            </div>
        </motion.div>
    );
}
