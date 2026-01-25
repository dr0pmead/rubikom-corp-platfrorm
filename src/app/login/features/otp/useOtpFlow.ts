import { useState, useEffect } from "react";
import { requestOtpSafe } from "@/lib/auth/api";

interface UseOtpFlowProps {
    identifier: string;
    powProof: { challengeId: string; nonce: string } | null;
}

export const useOtpFlow = ({ identifier, powProof }: UseOtpFlowProps) => {
    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [retrySeconds, setRetrySeconds] = useState(0);
    const [lastOtpConfirmed, setLastOtpConfirmed] = useState("");
    const [isCheckingSession, setIsCheckingSession] = useState(true);
    const [error, setError] = useState("");

    // Retry timer for OTP
    useEffect(() => {
        if (retrySeconds > 0) {
            const timer = setInterval(() => setRetrySeconds(s => s - 1), 1000);
            return () => clearInterval(timer);
        }
    }, [retrySeconds]);

    // Restore OTP state on mount
    useEffect(() => {
        const stored = localStorage.getItem("otp_session");
        if (stored) {
            try {
                const session = JSON.parse(stored);
                if (Date.now() < session.expiresAt) {
                    setLastOtpConfirmed(session.identifier);
                    setRetrySeconds(Math.ceil((session.expiresAt - Date.now()) / 1000));
                    // We can't set Step here because that's controlled by parent. 
                    // But we can signal that session exists.
                    // The parent logic (useEffect in login-form) used to check this and setStep("otp").
                    // For now, we just restore internal state.
                } else {
                    localStorage.removeItem("otp_session");
                }
            } catch (e) {
                localStorage.removeItem("otp_session");
            }
        }
        setIsCheckingSession(false);
    }, []);

    // Save OTP state
    useEffect(() => {
        // We only save if we have an active retry timer and identifier
        if (retrySeconds > 0 && identifier) {
            localStorage.setItem("otp_session", JSON.stringify({
                identifier,
                expiresAt: Date.now() + retrySeconds * 1000
            }));
        }
    }, [retrySeconds, identifier]);

    const handleResend = async (setErrorParent: (msg: string) => void, setIsProcessing: (v: boolean) => void) => {
        if (!identifier || retrySeconds > 0) return;
        setIsProcessing(true);
        setErrorParent("");
        try {
            const result = await requestOtpSafe({
                phone: identifier,
                deviceId: 'web-admin-panel',
                channel: 'sms',
                pow: powProof ?? undefined
            });
            if (!result.sent) {
                setErrorParent(result.error || "Failed to resend OTP");
                if (result.retryAfterSeconds > 0) setRetrySeconds(result.retryAfterSeconds);
                return;
            }
            setOtpSent(true);
            setRetrySeconds(result.retryAfterSeconds > 0 ? result.retryAfterSeconds : 120);
        } catch (err) {
            console.error("Resend OTP Error:", err);
            const message = err instanceof Error ? err.message : "Ошибка отправки кода";
            setErrorParent(message);
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        otp,
        setOtp,
        otpSent,
        setOtpSent,
        retrySeconds,
        setRetrySeconds,
        lastOtpConfirmed,
        setLastOtpConfirmed,
        isCheckingSession,
        handleResend
    };
};
