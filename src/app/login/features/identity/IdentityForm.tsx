import { TextInput } from '@gravity-ui/uikit';
import { Button } from "@/components/rplus-ui/Button";
import { Check, CircleX, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { RobotCheck } from "@/components/ui/robot-check";
import { AuthMethod } from '@/lib/auth/api';
import { ValidationResult } from '@/lib/auth/validation';

interface IdentityFormProps {
    identifier: string;
    onIdentifierUpdate: (val: string) => void;
    onIdentifierBlur: () => void;
    password: string;
    onPasswordUpdate: (val: string) => void;
    isIdentifying: boolean;
    isProcessing: boolean;
    isIdentifierComplete: boolean;
    identifierValidation: ValidationResult;
    userExists: boolean | null;
    authMethod: AuthMethod;
    showPasswordField: boolean;
    canProceed: boolean;
    retrySeconds: number;
    lastOtpConfirmed: string;
    error: string;
    handleVerify: (verified: boolean, proof?: { challengeId: string; nonce: string }) => void;
    handleAction: () => void;
}

export const IdentityForm = ({
    identifier,
    onIdentifierUpdate,
    onIdentifierBlur,
    password,
    onPasswordUpdate,
    isIdentifying,
    isProcessing,
    isIdentifierComplete,
    identifierValidation,
    userExists,
    authMethod,
    showPasswordField,
    canProceed,
    retrySeconds,
    lastOtpConfirmed,
    error,
    handleVerify,
    handleAction
}: IdentityFormProps) => {
    return (
        <motion.div
            key="identifier"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
        >
            <div className="space-y-4">
                <TextInput
                    size="xl"
                    view="normal"
                    value={identifier}
                    onUpdate={onIdentifierUpdate}
                    onBlur={onIdentifierBlur}
                    onKeyDown={(e) => e.key === "Enter" && canProceed && handleAction()}
                    placeholder="Логин, email или телефон..."
                    autoFocus
                    endContent={
                        isIdentifying ? (
                            <Loader2 className="h-4 w-4 animate-spin text-foreground/50 mr-2" />
                        ) : !isIdentifierComplete ? null : !identifierValidation.isValid ? (
                            <CircleX className="h-4 w-4 text-destructive/70 mr-2" />
                        ) : authMethod === "otp" || userExists === true ? (
                            <Check className="h-4 w-4 text-success/70 mr-2" />
                        ) : authMethod === "password" && userExists === false ? (
                            <CircleX className="h-4 w-4 text-destructive/70 mr-2" />
                        ) : null
                    }
                    hasClear
                />
            </div>

            <AnimatePresence>
                {showPasswordField && (
                    <motion.div
                        initial={{ opacity: 0, height: 0, scale: 0.95 }}
                        animate={{ opacity: 1, height: "auto", scale: 1 }}
                        exit={{ opacity: 0, height: 0, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="overflow-hidden"
                    >
                        <div className="pt-1 pb-1">
                            <TextInput
                                size="xl"
                                view="normal"
                                type="password"
                                placeholder="Ваш пароль"
                                value={password}
                                onUpdate={onPasswordUpdate}
                                onKeyDown={(e) => e.key === "Enter" && canProceed && handleAction()}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div>
                <RobotCheck
                    autoStart={true}
                    onVerify={handleVerify}
                    className="rounded-[16px] border-none bg-secondary/30"
                />
            </div>

            {error && (
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-[10px] text-destructive font-medium pt-0.5"
                >
                    {error}
                </motion.p>
            )}

            <div>
                <Button
                    size="xl"
                    view="action"
                    width="max"
                    onClick={() => handleAction()}
                    disabled={!canProceed || (retrySeconds > 0 && identifier === lastOtpConfirmed)}
                    loading={isProcessing}
                >
                    {showPasswordField ? (
                        "Войти"
                    ) : retrySeconds > 0 && identifier === lastOtpConfirmed ? (
                        `Повтор через ${Math.floor(retrySeconds / 60)}:${String(retrySeconds % 60).padStart(2, '0')}`
                    ) : (
                        "Продолжить"
                    )}
                </Button>
            </div>
        </motion.div>
    );
};
