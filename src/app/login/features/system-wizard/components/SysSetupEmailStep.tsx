import { Button, TextInput } from '@gravity-ui/uikit';
import { motion } from "framer-motion";

interface SysSetupEmailStepProps {
    sysRecoveryEmail: string;
    setSysRecoveryEmail: (val: string) => void;
    sysEmailCodeRequested: boolean;
    sysEmailCode: string;
    setSysEmailCode: (val: string) => void;
    error: string;
    isProcessing: boolean;
    handleSystemSubmit: () => void;
}

export const SysSetupEmailStep = ({
    sysRecoveryEmail,
    setSysRecoveryEmail,
    sysEmailCodeRequested,
    sysEmailCode,
    setSysEmailCode,
    error,
    isProcessing,
    handleSystemSubmit
}: SysSetupEmailStepProps) => {
    return (
        <motion.div
            key="sys_setup_email"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
        >
            <TextInput
                size="xl"
                view="normal"
                type="email"
                placeholder="Email для восстановления"
                value={sysRecoveryEmail}
                onUpdate={setSysRecoveryEmail}
                disabled={isProcessing}
            />

            {sysEmailCodeRequested && (
                <TextInput
                    size="xl"
                    view="normal"
                    placeholder="Код из docker logs"
                    value={sysEmailCode}
                    onUpdate={setSysEmailCode}
                    disabled={isProcessing}
                />
            )}

            {error && (
                <p className="text-[10px] text-destructive font-medium text-center">
                    {error}
                </p>
            )}

            <Button
                size="xl"
                view="action"
                width="max"
                onClick={handleSystemSubmit}
                disabled={
                    isProcessing ||
                    sysRecoveryEmail.trim().length === 0 ||
                    (sysEmailCodeRequested && sysEmailCode.trim().length < 4)
                }
                loading={isProcessing}
            >
                {sysEmailCodeRequested ? "Подтвердить код" : "Отправить код"}
            </Button>
        </motion.div>
    );
};
