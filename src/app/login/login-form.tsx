"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
    loginWithPasswordCookie,
    requestOtpSafe,
    verifyOtpCookie,
} from "@/lib/auth/api";
import { SecurityBadge } from "@/components/ui/security-info";
import { AnimatePresence } from "framer-motion";

// Types & Logic
import { AuthStep } from "./logic";

// Hooks
import { useIdentityFlow } from "./features/identity/useIdentityFlow";
import { useOtpFlow } from "./features/otp/useOtpFlow";
import { useSystemWizard } from "./features/system-wizard/useSystemWizard";

// Components
import { AuthHeader } from "./components/AuthHeader";
import { IdentityForm } from "./features/identity/IdentityForm"; // Was LoginIdentifierStep
import { OtpVerificationForm } from "./features/otp/OtpVerificationForm"; // Was LoginOtpStep

import { SysChangePasswordStep } from "./features/system-wizard/components/SysChangePasswordStep";
import { SysSetupEmailStep } from "./features/system-wizard/components/SysSetupEmailStep";
import { SysSetup2faStep } from "./features/system-wizard/components/SysSetup2faStep";
import { SysEnterTotpStep } from "./features/system-wizard/components/SysEnterTotpStep";
import { SysRecoveryStep } from "./features/system-wizard/components/SysRecoveryStep";

export default function LoginPage() {
    // Global Orchestration State
    const [step, setStep] = useState<AuthStep>("identifier");
    const [error, setError] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);

    // Security State (kept here or move to own hook? Keeping here for simplicity as it spans flows)
    const [powProof, setPowProof] = useState<{ challengeId: string; nonce: string } | null>(null);
    const [powVerified, setPowVerified] = useState(false);

    // Callbacks
    const handleVerify = (verified: boolean, proof?: { challengeId: string; nonce: string }) => {
        setPowVerified(verified);
        setPowProof(proof ?? null);
    };

    // --- Feature Hooks ---
    const identity = useIdentityFlow({ powVerified });
    const otp = useOtpFlow({ identifier: identity.identifier, powProof });

    // System wizard needs access to global setters
    const sys = useSystemWizard({
        identifier: identity.identifier,
        setStep,
        setError,
        setIsProcessing
    });

    // --- Actions ---

    const handleBack = () => {
        setStep("identifier");
        setError("");
        identity.setPassword("");
        otp.setOtp("");
        otp.setOtpSent(false);
        sys.resetSystemWizard();
        localStorage.removeItem("otp_session");
    };

    const handleSystemCancel = () => {
        setStep("identifier");
        setError("");
        identity.setPassword("");
        sys.resetSystemWizard();
    };

    // Main Login/OTP Action
    const handleAction = async (completedOtp?: string) => {
        if (identity.isBlocked) return;
        if (!powVerified || !powProof) {
            setError("Пройдите проверку безопасности");
            return;
        }

        if (identity.authMethod === "password" && step === "identifier") {
            // LOGIN FLOW
            setIsProcessing(true);
            setError("");
            try {
                const result = await loginWithPasswordCookie(identity.identifier, identity.password, "web-admin-panel", powProof);
                if (!result.success) {
                    if (sys.applySystemAction(result.action, result.tempToken, result.recoveryEmailMask)) return;
                    setError(result.error || "Login failed");
                    if (result.retryAfterSeconds && result.retryAfterSeconds > 0) otp.setRetrySeconds(result.retryAfterSeconds);
                    return;
                }
                window.location.href = "/";
            } catch (err) {
                console.error("Login Error:", err);
                const message = err instanceof Error ? err.message : "Ошибка входа";
                setError(message);
            } finally {
                setIsProcessing(false);
            }
        } else if (identity.authMethod === "otp" && step === "identifier") {
            // REQUEST OTP FLOW
            setIsProcessing(true);
            setError("");
            try {
                const result = await requestOtpSafe({
                    phone: identity.identifier,
                    deviceId: 'web-admin-panel',
                    channel: 'sms',
                    pow: powProof ?? undefined
                });
                if (!result.sent) {
                    setError(result.error || "Failed to send OTP");
                    if (result.retryAfterSeconds > 0) otp.setRetrySeconds(result.retryAfterSeconds);
                    return;
                }
                otp.setOtpSent(true);
                otp.setRetrySeconds(result.retryAfterSeconds > 0 ? result.retryAfterSeconds : 120);
                setStep("otp");
            } catch (err) {
                console.error("Request OTP Error:", err);
                const message = err instanceof Error ? err.message : "Ошибка отправки кода";
                setError(message);
            } finally {
                setIsProcessing(false);
            }
        } else if (step === "otp") {
            // OTP VERIFY FLOW
            setIsProcessing(true);
            try {
                const codeToVerify = (completedOtp ?? otp.otp).trim();
                const result = await verifyOtpCookie({
                    phone: identity.identifier,
                    code: codeToVerify,
                    deviceId: 'web-admin-panel'
                });
                if (!result.success) {
                    setError(result.error || "OTP verification failed");
                    if (result.retryAfterSeconds && result.retryAfterSeconds > 0) otp.setRetrySeconds(result.retryAfterSeconds);
                    return;
                }
                window.location.href = "/";
            } catch (err) {
                console.error("Verify OTP Error:", err);
                const message = err instanceof Error ? err.message : "Ошибка подтверждения";
                setError(message);
            } finally {
                setIsProcessing(false);
            }
        }
    };

    // Determine if password field should be visible (Derived from identity state)
    const showPasswordField = step === "identifier" && identity.userExists === true && identity.authMethod === "password" && !identity.isBlocked;

    const canProceedFromIdentifier =
        identity.identifierValidation.isValid &&
        !identity.isIdentifying &&
        !isProcessing &&
        !identity.isBlocked &&
        powVerified &&
        !!powProof &&
        (
            (identity.authMethod === "otp") ||
            (identity.authMethod === "password" && identity.userExists === true && identity.password.length > 0)
        );

    // Sync local Error state with Identity hook error (if hook sets it)
    // Actually identity hook has its own setError. We should probably merge visual error?
    // The Input component displays `error` passed to it.
    // In `IdentityForm`, it accepts `error` prop.
    // Let's use `error || identity.error`.

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5] dark:bg-background p-4 relative font-sans overflow-hidden">
            {/* Logo in top left */}
            <div className="absolute top-6 left-6 select-none pointer-events-none">
                <img src="/logo.svg" alt="RPlus" className="h-[28px]" />
            </div>

            <div className="flex flex-col items-center gap-6 w-full max-w-[400px]">
                <div className="w-full bg-white/95 dark:bg-card rounded-[28px] border border-black/5 dark:border-white/10 p-8 shadow-[0_18px_48px_rgba(0,0,0,0.10)] relative overflow-hidden">
                    <AuthHeader
                        step={step}
                        identifier={identity.identifier}
                        onBack={handleBack}
                        onCancel={handleSystemCancel}
                        sysRecoveryEmailMask={sys.sysRecoveryEmailMask}
                    />

                    {otp.isCheckingSession ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        </div>
                    ) : (
                        <AnimatePresence mode="wait" initial={false}>
                            {step === "identifier" && (
                                <IdentityForm
                                    identifier={identity.identifier}
                                    onIdentifierUpdate={identity.handleIdentifierChange}
                                    onIdentifierBlur={identity.handleIdentifierBlur}
                                    password={identity.password}
                                    onPasswordUpdate={identity.setPassword}
                                    isIdentifying={identity.isIdentifying}
                                    isProcessing={isProcessing}
                                    isIdentifierComplete={identity.isIdentifierComplete}
                                    identifierValidation={identity.identifierValidation}
                                    userExists={identity.userExists}
                                    authMethod={identity.authMethod}
                                    showPasswordField={showPasswordField || false}
                                    canProceed={canProceedFromIdentifier || false}
                                    retrySeconds={otp.retrySeconds}
                                    lastOtpConfirmed={otp.lastOtpConfirmed}
                                    error={error || identity.error}
                                    handleVerify={handleVerify}
                                    handleAction={() => handleAction()}
                                />
                            )}

                            {step === "otp" && (
                                <OtpVerificationForm
                                    otp={otp.otp}
                                    setOtp={otp.setOtp}
                                    error={error}
                                    isProcessing={isProcessing}
                                    retrySeconds={otp.retrySeconds}
                                    handleAction={handleAction}
                                    handleResend={() => otp.handleResend(setError, setIsProcessing)}
                                />
                            )}

                            {/* System Wizard Steps */}
                            {step === "sys_change_password" && (
                                <SysChangePasswordStep
                                    sysNewLogin={sys.sysNewLogin}
                                    setSysNewLogin={sys.setSysNewLogin}
                                    sysNewRecoveryEmail={sys.sysNewRecoveryEmail}
                                    setSysNewRecoveryEmail={sys.setSysNewRecoveryEmail}
                                    sysNewPassword={sys.sysNewPassword}
                                    setSysNewPassword={sys.setSysNewPassword}
                                    sysNewPasswordConfirm={sys.sysNewPasswordConfirm}
                                    setSysNewPasswordConfirm={sys.setSysNewPasswordConfirm}
                                    setError={setError}
                                    handleSystemSubmit={() => sys.handleSystemSubmit(step)}
                                    isProcessing={isProcessing}
                                    sysChangePasswordCanSubmit={sys.sysChangePasswordCanSubmit ?? false}
                                    sysLoginRules={sys.sysLoginRules}
                                    sysEmailRules={sys.sysEmailRules}
                                    sysPasswordRules={sys.sysPasswordRules}
                                    sysLoginBorderStyle={sys.sysLoginBorderStyle}
                                    sysEmailBorderStyle={sys.sysEmailBorderStyle}
                                    sysNewPasswordBorderStyle={sys.sysNewPasswordBorderStyle}
                                    sysConfirmPasswordBorderStyle={sys.sysConfirmPasswordBorderStyle}
                                />
                            )}

                            {step === "sys_setup_email" && (
                                <SysSetupEmailStep
                                    sysRecoveryEmail={sys.sysRecoveryEmail}
                                    setSysRecoveryEmail={sys.setSysRecoveryEmail}
                                    sysEmailCodeRequested={sys.sysEmailCodeRequested}
                                    sysEmailCode={sys.sysEmailCode}
                                    setSysEmailCode={sys.setSysEmailCode}
                                    error={error}
                                    isProcessing={isProcessing}
                                    handleSystemSubmit={() => sys.handleSystemSubmit(step)}
                                />
                            )}

                            {step === "sys_setup_2fa" && (
                                <SysSetup2faStep
                                    sysOtpAuthUri={sys.sysOtpAuthUri}
                                    sysDebugCode={sys.sysDebugCode}
                                    sysTotpCode={sys.sysTotpCode}
                                    setSysTotpCode={sys.setSysTotpCode}
                                    error={error}
                                    isProcessing={isProcessing}
                                    ensure2faSetup={sys.ensure2faSetup}
                                    handleSystemSubmit={(code) => sys.handleSystemSubmit(step, code)}
                                />
                            )}

                            {step === "sys_enter_totp" && (
                                <SysEnterTotpStep
                                    sysTotpCode={sys.sysTotpCode}
                                    setSysTotpCode={sys.setSysTotpCode}
                                    handleSystemSubmit={(code) => sys.handleSystemSubmit(step, code)}
                                    handleRecoveryInit={sys.handleRecoveryInit}
                                    error={error}
                                    isProcessing={isProcessing}
                                />
                            )}

                            {step === "sys_recovery" && (
                                <SysRecoveryStep
                                    sysRecoveryEmailMask={sys.sysRecoveryEmailMask}
                                    sysDebugCode={sys.sysDebugCode}
                                    sysRecoveryCode={sys.sysRecoveryCode}
                                    setSysRecoveryCode={sys.setSysRecoveryCode}
                                    error={error}
                                    isProcessing={isProcessing}
                                    handleSystemSubmit={(code) => sys.handleSystemSubmit(step, code)}
                                />
                            )}

                        </AnimatePresence>
                    )}
                </div>

                <SecurityBadge />
            </div>
        </div>
    );
}
