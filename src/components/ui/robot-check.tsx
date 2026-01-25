"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Shield, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Loader } from "./loader";
import { fetchChallenge, verifyChallenge, solveChallenge } from "@/lib/auth/pow-api";

type VerificationState = "unchecked" | "verifying" | "verified" | "failed";
type VerificationMode = "manual" | "auto-success" | "auto-retry";

interface RobotCheckProps {
    onVerify?: (verified: boolean, proof?: { challengeId: string, nonce: string }) => void;
    onExpire?: () => void;
    onFail?: () => void;
    className?: string;
    mode?: VerificationMode;
    autoStart?: boolean;
}

export function RobotCheck({ onVerify, onExpire, onFail, className, mode = "manual", autoStart = false }: RobotCheckProps) {
    // Initial state logic: if autoStart, show verifying immediately
    const [state, setState] = React.useState<VerificationState>(autoStart ? "verifying" : "unchecked");

    // Concurrency guards
    const verificationRef = React.useRef(false);
    const mountedRef = React.useRef(false);

    React.useEffect(() => {
        mountedRef.current = true;

        if (autoStart && !verificationRef.current) {
            handleVerificationRobust();
        }

        return () => {
            mountedRef.current = false;
        };
    }, [autoStart]);

    // Improved logic with explicit data passing
    const performVerificationLogic = async () => {
        const challenge = await fetchChallenge('auth');
        const nonce = await solveChallenge(challenge);
        const result = await verifyChallenge(challenge.challengeId, nonce);
        return { result, challengeId: challenge.challengeId, nonce };
    };

    const handleVerificationRobust = async () => {
        // Prevent double execution (React Strict Mode or fast clicks)
        if (verificationRef.current) return;
        verificationRef.current = true;

        if (mountedRef.current) setState("verifying");

        try {
            // Run verification AND minimum delay in parallel
            // This ensures the spinner is visible for at least 500ms
            const [data] = await Promise.all([
                performVerificationLogic(),
                new Promise(resolve => setTimeout(resolve, 500))
            ]);

            if (!mountedRef.current) return;

            if (data.result.isValid) {
                setState("verified");
                onVerify?.(true, { challengeId: data.challengeId, nonce: data.nonce });
            } else {
                throw new Error(data.result.error || "Verification failed");
            }
        } catch (error) {
            if (!mountedRef.current) return;
            console.error("PoW Error:", error);
            setState("failed");
            onVerify?.(false);
            onFail?.();

            // Reset guard to allow retry after failure
            verificationRef.current = false;

            setTimeout(() => {
                if (mountedRef.current) setState("unchecked");
            }, 2000);
        }
    };

    const handleClick = () => {
        if (state !== "unchecked" && state !== "failed") return;
        if (verificationRef.current) return; // Prevent click if already running
        handleVerificationRobust();
    };

    return (
        <div className={cn(
            "relative w-full rounded-xl border border-border bg-surface px-4 py-2 transition-all cursor-pointer shadow-none",
            state === "unchecked" && "hover:bg-surface-hover",
            state === "failed" && "hover:bg-surface-hover",
            (state === "verifying" || state === "verified") && "cursor-default",
            className
        )}
            onClick={handleClick}
        >
            <div className="flex items-center gap-3">
                {/* Checkbox/Icon Container */}
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                    <AnimatePresence mode="wait">
                        {state === "unchecked" && (
                            <motion.div
                                key="checkbox"
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                transition={{ duration: 0.15, ease: "easeOut" }}
                                className="h-7 w-7 rounded border-2 border-border bg-muted/20"
                            />
                        )}
                        {state === "verifying" && (
                            <motion.div
                                key="verifying"
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1, rotate: 360 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                transition={{
                                    scale: { duration: 0.15 },
                                    opacity: { duration: 0.15 },
                                    rotate: { duration: 1, repeat: Infinity, ease: "linear" }
                                }}
                            >
                                <Loader variant="spinner" size="md" color="white" />
                            </motion.div>
                        )}
                        {state === "verified" && (
                            <motion.div
                                key="verified"
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-success/90 dark:bg-success ring-4 ring-success/10"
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
                                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/90 dark:bg-destructive ring-4 ring-destructive/10"
                            >
                                <X className="h-5 w-5 text-white" strokeWidth={3} />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Text - Entrance and Exit animations */}
                <div className="flex-1 min-w-0 h-10 flex items-center">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={state}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 8 }}
                            transition={{ duration: 0.2, ease: "easeInOut" }}
                            className="flex-1"
                        >
                            {state === "unchecked" && (
                                <div className="flex flex-col">
                                    <span className="text-[14px] font-medium text-foreground tracking-tight line-clamp-1">Я не робот</span>
                                    <span className="text-[9px] text-foreground-subtle font-normal tracking-wide">Security by RPlus</span>
                                </div>
                            )}
                            {state === "verifying" && <span className="text-sm font-medium text-foreground/70">Выполняется проверка...</span>}
                            {state === "verified" && <span className="text-sm font-medium text-foreground/70">Проверка пройдена</span>}
                            {state === "failed" && <span className="text-sm font-medium text-foreground/70">Попробуйте снова</span>}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Shield Icon - Right Side */}
                <motion.div
                    initial={{ opacity: 0.3 }}
                    animate={{ opacity: state === "verified" ? 0.5 : 0.3 }}
                    transition={{ duration: 0.3 }}
                >
                    <div className="flex items-center justify-center pointer-events-none opacity-20">
                        <Shield className="h-5 w-5 text-foreground" />
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
