import { useCallback, useMemo, useState } from "react";
import {
    systemChangePassword,
    systemRecoveryInit,
    systemRecoveryVerify,
    systemUpdateProfile,
    systemSetRecoveryEmail,
    systemVerify2fa,
    systemVerifyTotp,
    systemSetup2fa
} from "@/lib/auth/api";
import {
    useSysPasswordRules,
    useSysLoginRules,
    useSysEmailRules,
    useSysInputBorderStyle,
    AuthStep
} from "@/app/login/logic";

// Re-export specific sub-components if needed or just use them directly in the features folder
// We will manage the state here and return handlers/state for the wizard.

interface UseSystemWizardProps {
    identifier: string;
    setStep: (step: AuthStep) => void;
    setError: (msg: string) => void;
    setIsProcessing: (v: boolean) => void;
}

export const useSystemWizard = ({ identifier, setStep, setError, setIsProcessing }: UseSystemWizardProps) => {
    // System admin wizard state
    const [sysTempToken, setSysTempToken] = useState("");
    const [sysRecoveryEmailMask, setSysRecoveryEmailMask] = useState("");

    // Step: Change Password
    const [sysNewPassword, setSysNewPassword] = useState("");
    const [sysNewPasswordConfirm, setSysNewPasswordConfirm] = useState("");
    const [sysNewLogin, setSysNewLogin] = useState("");
    const [sysNewRecoveryEmail, setSysNewRecoveryEmail] = useState("");

    // Step: Setup Email
    const [sysRecoveryEmail, setSysRecoveryEmail] = useState("");
    const [sysEmailCode, setSysEmailCode] = useState("");
    const [sysEmailCodeRequested, setSysEmailCodeRequested] = useState(false);

    // Step: Setup/Verify 2FA
    const [sysTotpCode, setSysTotpCode] = useState("");
    const [sysOtpAuthUri, setSysOtpAuthUri] = useState("");
    const [sysDebugCode, setSysDebugCode] = useState("");
    const [sys2faSetupRequested, setSys2faSetupRequested] = useState(false);

    // Step: Recovery
    const [sysRecoveryCode, setSysRecoveryCode] = useState("");

    // Logic Hooks
    const sysPasswordRules = useSysPasswordRules(sysNewPassword, sysNewPasswordConfirm);
    const sysLoginRules = useSysLoginRules(sysNewLogin);
    const sysEmailRules = useSysEmailRules(sysNewRecoveryEmail);

    const sysNewPasswordBorderStyle = useSysInputBorderStyle(sysNewPassword, sysPasswordRules.lengthOk);
    const sysConfirmPasswordBorderStyle = useSysInputBorderStyle(sysNewPasswordConfirm, sysPasswordRules.matches ?? false);
    const sysLoginBorderStyle = useSysInputBorderStyle(sysNewLogin, sysLoginRules.ok);
    const sysEmailBorderStyle = useSysInputBorderStyle(sysNewRecoveryEmail, sysEmailRules.ok);

    const sysChangePasswordCanSubmit = useMemo(() => {
        return sysLoginRules.ok && sysEmailRules.ok && sysPasswordRules.canSubmit;
    }, [sysLoginRules.ok, sysEmailRules.ok, sysPasswordRules.canSubmit]);


    const resetSystemWizard = () => {
        setSysTempToken("");
        setSysRecoveryEmailMask("");
        setSysNewPassword("");
        setSysNewPasswordConfirm("");
        setSysNewLogin("");
        setSysNewRecoveryEmail("");
        setSysRecoveryEmail("");
        setSysEmailCode("");
        setSysEmailCodeRequested(false);
        setSysTotpCode("");
        setSysRecoveryCode("");
        setSysOtpAuthUri("");
        setSysDebugCode("");
        setSys2faSetupRequested(false);
    };

    const applySystemAction = (action?: string, tempToken?: string, recoveryEmailMask?: string) => {
        if (!action || !tempToken) return false;

        setSysTempToken(tempToken);
        setSysRecoveryEmailMask(recoveryEmailMask || "");
        setError("");

        switch (action) {
            case "CHANGE_PASSWORD":
                setSysNewPassword("");
                setSysNewPasswordConfirm("");
                setSysNewLogin(identifier.trim());
                setSysNewRecoveryEmail("");
                setStep("sys_change_password");
                return true;
            case "SETUP_EMAIL":
                setSysRecoveryEmail("");
                setSysEmailCode("");
                setSysEmailCodeRequested(false);
                setStep("sys_setup_email");
                return true;
            case "SETUP_2FA":
                setSysTotpCode("");
                setSysOtpAuthUri("");
                setSysDebugCode("");
                setSys2faSetupRequested(false);
                setStep("sys_setup_2fa");
                return true;
            case "ENTER_TOTP":
                setSysTotpCode("");
                setStep("sys_enter_totp");
                return true;
            default:
                return false;
        }
    };

    const ensure2faSetup = useCallback(async () => {
        if (!sysTempToken)
            return;

        // IMPORTANT: calling setup twice regenerates the secret and makes previously scanned QR invalid.
        if (sysOtpAuthUri || sys2faSetupRequested)
            return;

        setSys2faSetupRequested(true);
        setIsProcessing(true);
        setError("");

        try {
            const res = await systemSetup2fa(sysTempToken);

            if (!res.success) {
                // Expecting ActionRequired with otpauthUri for SETUP_2FA.
                if (res.action && res.tempToken) {
                    setSysTempToken(res.tempToken);
                    setSysRecoveryEmailMask(res.recoveryEmailMask || "");
                }

                if (res.otpauthUri) setSysOtpAuthUri(res.otpauthUri);
                if (res.debugCode) setSysDebugCode(res.debugCode);

                if (!res.otpauthUri) {
                    setSys2faSetupRequested(false);
                    setError(res.error || "Не удалось сформировать QR-код");
                }

                return;
            }

            // Unexpected but handle gracefully
            if (res.otpauthUri) setSysOtpAuthUri(res.otpauthUri);
            if (res.debugCode) setSysDebugCode(res.debugCode);
            if (res.tempToken) setSysTempToken(res.tempToken);
        } catch (err) {
            setSys2faSetupRequested(false);
            const message = err instanceof Error ? err.message : "Ошибка настройки 2FA";
            setError(message);
        } finally {
            setIsProcessing(false);
        }
    }, [setError, setIsProcessing, sys2faSetupRequested, sysOtpAuthUri, sysTempToken]);

    const handleSystemSubmit = async (step: AuthStep, completedCode?: string) => {
        if (!sysTempToken) {
            setError("Missing session token");
            return;
        }

        setIsProcessing(true);
        setError("");
        try {
            if (step === "sys_change_password") {
                const login = sysLoginRules.value;
                const recoveryEmail = sysEmailRules.value;

                if (!sysLoginRules.ok) {
                    setError("Введите корректный логин (3–64 символа: a-z, 0-9, . _ -)");
                    return;
                }

                if (!sysEmailRules.ok) {
                    setError("Введите корректный email для восстановления");
                    return;
                }

                const prof = await systemUpdateProfile(sysTempToken, { login, recoveryEmail });
                if (!prof.success) {
                    if (prof.tempToken) setSysTempToken(prof.tempToken);
                    if (prof.recoveryEmailMask) setSysRecoveryEmailMask(prof.recoveryEmailMask);

                    if (!prof.action) {
                        setError(prof.error || "Не удалось обновить профиль");
                        return;
                    }
                }

                if (sysNewPassword.length < 12) {
                    setError("Пароль должен быть не короче 12 символов");
                    return;
                }
                if (sysNewPassword !== sysNewPasswordConfirm) {
                    setError("Пароли не совпадают");
                    return;
                }
                if (!sysPasswordRules.canSubmit) {
                    setError("Пароль должен соответствовать правилам");
                    return;
                }

                const res = await systemChangePassword(sysTempToken, sysNewPassword);
                if (!res.success && res.action && res.tempToken) {
                    applySystemAction(res.action, res.tempToken, res.recoveryEmailMask);
                    return;
                }

                if (!res.success) {
                    setError(res.error || "Не удалось сменить пароль");
                    return;
                }

                setStep("identifier");
                resetSystemWizard();
                return;
            }

            if (step === "sys_setup_email") {
                const email = sysRecoveryEmail.trim();
                if (!email.includes("@")) {
                    setError("Введите корректный email");
                    return;
                }

                if (!sysEmailCodeRequested) {
                    const res = await systemSetRecoveryEmail(sysTempToken, email);
                    if (!res.success) {
                        if (applySystemAction(res.action, res.tempToken, res.recoveryEmailMask)) return;
                        setError(res.error || "Не удалось отправить код на email");
                        return;
                    }

                    setSysRecoveryEmailMask(res.recoveryEmailMask || "");
                    setSysEmailCode("");
                    setSysEmailCodeRequested(true);
                    return;
                }

                const code = sysEmailCode.trim();
                if (code.length < 4) {
                    setError("Введите код из логов");
                    return;
                }

                const res = await systemSetRecoveryEmail(sysTempToken, email, code);
                if (!res.success) {
                    if (applySystemAction(res.action, res.tempToken, res.recoveryEmailMask)) return;
                    setError(res.error || "Неверный код");
                    return;
                }

                if (applySystemAction(res.action, res.tempToken, res.recoveryEmailMask)) return;
                setStep("sys_setup_2fa");
                return;
            }

            if (step === "sys_setup_2fa") {
                const code = (completedCode ?? sysTotpCode).trim();
                if (code.length !== 6) {
                    setError("Введите 6-значный код");
                    return;
                }

                const res = await systemVerify2fa(sysTempToken, code);
                if (!res.success) {
                    if (applySystemAction(res.action, res.tempToken, res.recoveryEmailMask)) return;
                    setError(res.error || "Неверный код");
                    return;
                }

                window.location.href = "/";
                return;
            }

            if (step === "sys_enter_totp") {
                const code = (completedCode ?? sysTotpCode).trim();
                if (code.length !== 6) {
                    setError("Введите 6-значный код");
                    return;
                }

                const res = await systemVerifyTotp(sysTempToken, code);
                if (!res.success) {
                    if (applySystemAction(res.action, res.tempToken, res.recoveryEmailMask)) return;
                    setError(res.error || "Неверный код");
                    return;
                }

                window.location.href = "/";
                return;
            }

            if (step === "sys_recovery") {
                const code = (completedCode ?? sysRecoveryCode).trim();
                if (code.length !== 6) {
                    setError("Введите 6-значный код");
                    return;
                }

                const res = await systemRecoveryVerify(sysTempToken, code);
                if (!res.success) {
                    if (applySystemAction(res.action, res.tempToken, res.recoveryEmailMask)) return;
                    setError(res.error || "Неверный код");
                    return;
                }

                // Recovery forces re-setup of 2FA (no login without 2FA).
                if (applySystemAction(res.action, res.tempToken, res.recoveryEmailMask)) return;
                setStep("sys_setup_2fa");
                return;
            }
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRecoveryInit = async () => {
        if (!sysTempToken) {
            setError("Missing session token");
            return;
        }

        setIsProcessing(true);
        setError("");
        try {
            const res = await systemRecoveryInit(sysTempToken);
            if (!res.success && res.action && res.tempToken) {
                applySystemAction(res.action, res.tempToken, res.recoveryEmailMask);
                return;
            }
            if (res.recoveryEmailMask) setSysRecoveryEmailMask(res.recoveryEmailMask);
            if (res.debugCode) setSysDebugCode(res.debugCode);
            setSysRecoveryCode("");
            setStep("sys_recovery");
        } catch (err) {
            const message = err instanceof Error ? err.message : "Ошибка восстановления";
            setError(message);
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        sysTempToken, setSysTempToken,
        sysRecoveryEmailMask, setSysRecoveryEmailMask,
        sysNewPassword, setSysNewPassword,
        sysNewPasswordConfirm, setSysNewPasswordConfirm,
        sysNewLogin, setSysNewLogin,
        sysNewRecoveryEmail, setSysNewRecoveryEmail,
        sysRecoveryEmail, setSysRecoveryEmail,
        sysEmailCode, setSysEmailCode,
        sysEmailCodeRequested, setSysEmailCodeRequested,
        sysTotpCode, setSysTotpCode,
        sysRecoveryCode, setSysRecoveryCode,
        sysOtpAuthUri, setSysOtpAuthUri,
        sysDebugCode, setSysDebugCode,
        sysPasswordRules,
        sysLoginRules,
        sysEmailRules,
        sysNewPasswordBorderStyle,
        sysConfirmPasswordBorderStyle,
        sysLoginBorderStyle,
        sysEmailBorderStyle,
        sysChangePasswordCanSubmit,
        resetSystemWizard,
        applySystemAction,
        ensure2faSetup,
        handleSystemSubmit,
        handleRecoveryInit
    };
};
