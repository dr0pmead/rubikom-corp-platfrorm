import { Button } from '@gravity-ui/uikit';
import { motion } from "framer-motion";
import { OtpInput } from "@/components/ui/otp-input";

interface SysRecoveryStepProps {
    sysRecoveryEmailMask: string;
    sysDebugCode: string;
    sysRecoveryCode: string;
    setSysRecoveryCode: (val: string) => void;
    error: string;
    isProcessing: boolean;
    handleSystemSubmit: (code?: string) => void;
}

export const SysRecoveryStep = ({
    sysRecoveryEmailMask,
    sysDebugCode,
    sysRecoveryCode,
    setSysRecoveryCode,
    error,
    isProcessing,
    handleSystemSubmit
}: SysRecoveryStepProps) => {
    return (
        <motion.div
            key="sys_recovery"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
        >
            <div className="text-[12px] text-foreground/60 text-center">
                Код отправлен на {sysRecoveryEmailMask || "email"}
            </div>
            {sysDebugCode && (
                <div className="text-[11px] text-foreground/60 text-center">
                    Debug: {sysDebugCode}
                </div>
            )}
            <div className="flex justify-center py-2">
                <OtpInput
                    value={sysRecoveryCode}
                    onChange={setSysRecoveryCode}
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
                disabled={isProcessing || sysRecoveryCode.trim().length < 6}
                loading={isProcessing}
                style={{ display: "none" }}
            >
                Подтвердить
            </Button>

            <p className="text-[10px] text-foreground/50 text-center font-medium">
                Код проверяется автоматически
            </p>
        </motion.div>
    );
};
