"use client";

import { Button } from '@gravity-ui/uikit';
import { Loader2 } from 'lucide-react';
import { motion } from "framer-motion";
import { OtpInput } from "@/components/ui/otp-input";
import { QRCodeCanvas } from "qrcode.react";
import { useEffect } from "react";

interface SysSetup2faStepProps {
    sysOtpAuthUri: string;
    sysDebugCode: string;
    sysTotpCode: string;
    setSysTotpCode: (val: string) => void;
    error: string;
    isProcessing: boolean;
    ensure2faSetup: () => Promise<void>;
    handleSystemSubmit: (code?: string) => void;
}

export const SysSetup2faStep = ({
    sysOtpAuthUri,
    sysDebugCode,
    sysTotpCode,
    setSysTotpCode,
    error,
    isProcessing,
    ensure2faSetup,
    handleSystemSubmit
}: SysSetup2faStepProps) => {
    useEffect(() => {
        if (!sysOtpAuthUri) {
            void ensure2faSetup();
        }
    }, [sysOtpAuthUri, ensure2faSetup]);

    return (
        <motion.div
            key="sys_setup_2fa"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
        >
            <div className="flex flex-col items-center gap-3 py-2">
                {sysOtpAuthUri ? (
                    <QRCodeCanvas value={sysOtpAuthUri} size={180} />
                ) : (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                )}

                {sysDebugCode && (
                    <div className="text-[11px] text-foreground/60 text-center">
                        Debug: {sysDebugCode}
                    </div>
                )}
            </div>

            <div className="flex justify-center py-2">
                <OtpInput
                    value={sysTotpCode}
                    onChange={setSysTotpCode}
                    maxLength={6}
                    onComplete={(value) => handleSystemSubmit(value)}
                    disabled={isProcessing}
                />
            </div>

            {error && (
                <p className="text-[10px] text-destructive font-medium text-center">
                    {error}
                </p>
            )}

            <Button
                size="xl"
                view="action"
                width="max"
                onClick={() => handleSystemSubmit()}
                disabled={isProcessing || sysTotpCode.length < 6}
                loading={isProcessing}
                style={{ display: "none" }}
            >
                Подтвердить 2FA
            </Button>
        </motion.div>
    );
};
