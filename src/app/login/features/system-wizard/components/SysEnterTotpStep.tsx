import { Button } from '@gravity-ui/uikit';
import { motion } from "framer-motion";
import { OtpInput } from "@/components/ui/otp-input";

interface SysEnterTotpStepProps {
    sysTotpCode: string;
    setSysTotpCode: (val: string) => void;
    handleSystemSubmit: (code?: string) => void;
    handleRecoveryInit: () => void;
    error: string;
    isProcessing: boolean;
}

export const SysEnterTotpStep = ({
    sysTotpCode,
    setSysTotpCode,
    handleSystemSubmit,
    handleRecoveryInit,
    error,
    isProcessing
}: SysEnterTotpStepProps) => {
    return (
        <motion.div
            key="sys_enter_totp"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
        >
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
                Войти
            </Button>
            <Button
                view="flat"
                size="l"
                width="max"
                onClick={handleRecoveryInit}
                disabled={isProcessing}
                className="clean-back-button hover:text-primary transition-colors"
            >
                Нет доступа к телефону?
            </Button>
        </motion.div>
    );
};
