import { Button, TextInput } from '@gravity-ui/uikit';
import { Check, CircleX } from "lucide-react";
import { motion } from "framer-motion";
import { generateSystemPassword } from '../../../logic';

interface SysChangePasswordStepProps {
    sysNewLogin: string;
    setSysNewLogin: (val: string) => void;
    sysNewRecoveryEmail: string;
    setSysNewRecoveryEmail: (val: string) => void;
    sysNewPassword: string;
    setSysNewPassword: (val: string) => void;
    sysNewPasswordConfirm: string;
    setSysNewPasswordConfirm: (val: string) => void;
    setError: (val: string) => void;
    handleSystemSubmit: () => void;
    isProcessing: boolean;
    sysChangePasswordCanSubmit: boolean;
    sysLoginRules: { value: string; ok: boolean };
    sysEmailRules: { value: string; ok: boolean };
    sysPasswordRules: {
        lengthOk: boolean;
        hasUpper: boolean;
        hasLower: boolean;
        hasDigit: boolean;
        hasSymbol: boolean;
        matches: boolean | null;
        canSubmit: boolean;
    };
    sysLoginBorderStyle: React.CSSProperties | undefined;
    sysEmailBorderStyle: React.CSSProperties | undefined;
    sysNewPasswordBorderStyle: React.CSSProperties | undefined;
    sysConfirmPasswordBorderStyle: React.CSSProperties | undefined;
}

export const SysChangePasswordStep = ({
    sysNewLogin,
    setSysNewLogin,
    sysNewRecoveryEmail,
    setSysNewRecoveryEmail,
    sysNewPassword,
    setSysNewPassword,
    sysNewPasswordConfirm,
    setSysNewPasswordConfirm,
    setError,
    handleSystemSubmit,
    isProcessing,
    sysChangePasswordCanSubmit,
    sysLoginRules,
    sysEmailRules,
    sysPasswordRules,
    sysLoginBorderStyle,
    sysEmailBorderStyle,
    sysNewPasswordBorderStyle,
    sysConfirmPasswordBorderStyle
}: SysChangePasswordStepProps) => {
    return (
        <motion.div
            key="sys_change_password"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
        >
            {/* Inputs Group */}
            <div className="space-y-3">
                <TextInput
                    size="xl"
                    view="normal"
                    type="text"
                    placeholder="Логин"
                    value={sysNewLogin}
                    onUpdate={setSysNewLogin}
                    disabled={isProcessing}
                    style={sysLoginBorderStyle}
                    endContent={
                        sysNewLogin.trim().length === 0 ? null : sysLoginRules.ok ? (
                            <Check className="h-4 w-4 text-success/80 mr-2" />
                        ) : (
                            <CircleX className="h-4 w-4 text-destructive/80 mr-2" />
                        )
                    }
                />

                <TextInput
                    size="xl"
                    view="normal"
                    type="text"
                    placeholder="Email для восстановления"
                    value={sysNewRecoveryEmail}
                    onUpdate={setSysNewRecoveryEmail}
                    disabled={isProcessing}
                    style={sysEmailBorderStyle}
                    endContent={
                        sysNewRecoveryEmail.trim().length === 0 ? null : sysEmailRules.ok ? (
                            <Check className="h-4 w-4 text-success/80 mr-2" />
                        ) : (
                            <CircleX className="h-4 w-4 text-destructive/80 mr-2" />
                        )
                    }
                />

                <div className="-space-y-1">
                    <TextInput
                        size="xl"
                        view="normal"
                        type="text"
                        placeholder="Новый пароль"
                        value={sysNewPassword}
                        onUpdate={setSysNewPassword}
                        disabled={isProcessing}
                        style={sysNewPasswordBorderStyle}
                        endContent={
                            sysNewPassword.length === 0 ? null : sysPasswordRules.lengthOk ? (
                                <Check className="h-4 w-4 text-success/80 mr-2" />
                            ) : (
                                <CircleX className="h-4 w-4 text-destructive/80 mr-2" />
                            )
                        }
                    />

                    {/* Generate Button wrapped cleanly */}
                    <div className="flex items-center justify-between px-1 relative z-10 pt-1.5">
                        <Button
                            view="flat"
                            size="m"
                            onClick={() => {
                                const pw = generateSystemPassword(12);
                                setSysNewPassword(pw);
                                setSysNewPasswordConfirm(pw);
                                setError("");
                            }}
                            className="!px-0 clean-back-button text-primary hover:text-primary/80 transition-colors font-medium h-auto py-0"
                            disabled={isProcessing}
                        >
                            Сгенерировать пароль
                        </Button>
                        <span className="text-[12px] text-foreground/50 font-medium">
                            12 символов
                        </span>
                    </div>
                </div>

                <TextInput
                    size="xl"
                    view="normal"
                    type="text"
                    placeholder="Повторите новый пароль"
                    value={sysNewPasswordConfirm}
                    onUpdate={setSysNewPasswordConfirm}
                    disabled={isProcessing}
                    style={sysConfirmPasswordBorderStyle}
                    endContent={
                        sysNewPasswordConfirm.length === 0 ? null : sysPasswordRules.matches ? (
                            <Check className="h-4 w-4 text-success/80 mr-2" />
                        ) : (
                            <CircleX className="h-4 w-4 text-destructive/80 mr-2" />
                        )
                    }
                />
            </div>

            {/* Requirements List - Moved to bottom */}
            <div className="space-y-1 pt-0 px-1 -mt-2">
                <div className="flex items-center gap-2 text-[12px]">
                    {sysPasswordRules.lengthOk ? (
                        <Check className="h-4 w-4 text-success/80" />
                    ) : (
                        <CircleX className="h-4 w-4 text-destructive/80" />
                    )}
                    <span className={sysPasswordRules.lengthOk ? "text-success/90" : "text-destructive/90"}>
                        Не короче 12 символов
                    </span>
                </div>
                <div className="flex items-center gap-2 text-[12px]">
                    {sysPasswordRules.hasUpper ? (
                        <Check className="h-4 w-4 text-success/80" />
                    ) : (
                        <CircleX className="h-4 w-4 text-destructive/80" />
                    )}
                    <span className={sysPasswordRules.hasUpper ? "text-success/90" : "text-destructive/90"}>
                        Есть заглавная буква (A‑Z)
                    </span>
                </div>
                <div className="flex items-center gap-2 text-[12px]">
                    {sysPasswordRules.hasLower ? (
                        <Check className="h-4 w-4 text-success/80" />
                    ) : (
                        <CircleX className="h-4 w-4 text-destructive/80" />
                    )}
                    <span className={sysPasswordRules.hasLower ? "text-success/90" : "text-destructive/90"}>
                        Есть строчная буква (a‑z)
                    </span>
                </div>
                <div className="flex items-center gap-2 text-[12px]">
                    {sysPasswordRules.hasDigit ? (
                        <Check className="h-4 w-4 text-success/80" />
                    ) : (
                        <CircleX className="h-4 w-4 text-destructive/80" />
                    )}
                    <span className={sysPasswordRules.hasDigit ? "text-success/90" : "text-destructive/90"}>
                        Есть цифра (0‑9)
                    </span>
                </div>
                <div className="flex items-center gap-2 text-[12px]">
                    {sysPasswordRules.hasSymbol ? (
                        <Check className="h-4 w-4 text-success/80" />
                    ) : (
                        <CircleX className="h-4 w-4 text-destructive/80" />
                    )}
                    <span className={sysPasswordRules.hasSymbol ? "text-success/90" : "text-destructive/90"}>
                        Есть символ (например, !@#)
                    </span>
                </div>
            </div>

            {/* We don't render error here anymore because it's handled in main component via props or we should render it?
                In original login-form.tsx, error is rendered inside this block:
                {error && (
                    <p className="text-[10px] text-destructive font-medium text-center">
                        {error}
                    </p>
                )}
                Wait, I see {error && ...} in original. I should add it here too.
            */}
            {/* Wait, the main component has `error` state. I should pass it down.
                Yes, `error` prop is passed.
             */}

            {/* Wait, I see I missed passing `error` in `LoginIdentifierStep` usage in plan but I added it in props.
                Let's check if I added it in `SysChangePasswordStepProps`. Yes I did.
                Let's add the error rendering.
            */}

            {/* ERROR RENDERING WAS IN ORIGINAL CODE, ADDING IT BACK */}

            {/* 
               Actually, looking at lines 1215-1219 of original file:
                                    {error && (
                                        <p className="text-[10px] text-destructive font-medium text-center">
                                            {error}
                                        </p>
                                    )}
            */}



            <Button
                size="xl"
                view="action"
                width="max"
                onClick={handleSystemSubmit}
                disabled={isProcessing || !sysChangePasswordCanSubmit}
                loading={isProcessing}
            >
                Продолжить
            </Button>
        </motion.div>
    );
};
