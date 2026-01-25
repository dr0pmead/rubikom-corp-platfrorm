import { Button } from '@gravity-ui/uikit';
import { motion } from "framer-motion";
import { OtpInput } from "@/components/ui/otp-input";

interface LoginOtpStepProps {
    otp: string;
    setOtp: (val: string) => void;
    error: string;
    isProcessing: boolean;
    retrySeconds: number;
    handleAction: (val?: string) => void;
    handleResend: () => void;
}

export const OtpVerificationForm = ({
    otp,
    setOtp,
    error,
    isProcessing,
    retrySeconds,
    handleAction,
    handleResend
}: LoginOtpStepProps) => {
    return (
        <motion.div
            key="otp"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
        >
            <div className="flex justify-center py-2">
                <OtpInput
                    value={otp}
                    onChange={setOtp}
                    maxLength={6}
                    onComplete={(value) => handleAction(value)}
                    disabled={isProcessing}
                />
            </div>

            {error && <p className="text-[10px] text-destructive font-medium text-center">{error}</p>}

            <div className="space-y-4 pt-2">
                <Button
                    size="xl"
                    view="action"
                    width="max"
                    onClick={() => handleAction()}
                    disabled={otp.length < 6}
                    loading={isProcessing}
                    style={{ display: "none" }}
                >
                    Подтвердить
                </Button>
                <div className="text-center">
                    {retrySeconds > 0 ? (
                        <p className="text-[10px] font-medium" style={{ color: "#FF8F94" }}>Запросить повторно через {Math.floor(retrySeconds / 60)}:{String(retrySeconds % 60).padStart(2, '0')}</p>
                    ) : (
                        <Button
                            view="flat"
                            size="l"
                            width="max"
                            onClick={handleResend}
                            disabled={isProcessing}
                            className="clean-back-button hover:text-primary transition-colors"
                        >
                            Отправить код еще раз
                        </Button>
                    )}
                </div>
            </div>
        </motion.div>
    );
};
