import { useState, useRef, useCallback, useEffect } from "react";
import { validateIdentifier, detectIdentifierType, sanitizeInput } from "@/lib/auth/validation";
import { identifyUser, AuthMethod } from "@/lib/auth/api";

interface UseIdentityFlowProps {
    powVerified: boolean;
}

export const useIdentityFlow = ({ powVerified }: UseIdentityFlowProps) => {
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [isIdentifying, setIsIdentifying] = useState(false);
    const [userExists, setUserExists] = useState<boolean | null>(null);
    const [authMethod, setAuthMethod] = useState<AuthMethod>("password");
    const [isBlocked, setIsBlocked] = useState(false);
    const [error, setError] = useState("");

    const passwordInputRef = useRef<HTMLInputElement>(null);
    const identifyTimerRef = useRef<NodeJS.Timeout | null>(null);

    // Memoized validation (derived state)
    const sanitizedIdentifier = sanitizeInput(identifier);
    const identifierValidation = validateIdentifier(sanitizedIdentifier);
    const type = detectIdentifierType(sanitizedIdentifier);
    const digitsOnly = sanitizedIdentifier.replace(/\D/g, "");

    let isIdentifierComplete = false;
    if (type === "phone") isIdentifierComplete = digitsOnly.length === 11;
    else if (type === "email") {
        const at = sanitizedIdentifier.indexOf("@");
        isIdentifierComplete = at > 0 && sanitizedIdentifier.indexOf(".", at + 2) > at + 1;
    }
    else if (type === "login") isIdentifierComplete = sanitizedIdentifier.length >= 3;


    const performIdentify = useCallback(async (value: string) => {
        if (!value || value.length < 3) {
            setUserExists(null);
            setIsIdentifying(false);
            return;
        }

        if (!powVerified) {
            setUserExists(null);
            setIsIdentifying(false);
            return;
        }

        const sanitized = sanitizeInput(value);
        const validation = validateIdentifier(sanitized);
        if (!validation.isValid) return;

        const type = detectIdentifierType(sanitized);
        const digitsOnly = sanitized.replace(/\D/g, "");
        const isComplete =
            type === "phone"
                ? digitsOnly.length === 11
                : type === "email"
                    ? (() => {
                        const at = sanitized.indexOf("@");
                        return at > 0 && sanitized.indexOf(".", at + 2) > at + 1;
                    })()
                    : type === "login"
                        ? sanitized.length >= 3
                        : false;

        if (!isComplete) {
            setUserExists(null);
            return;
        }

        setIsIdentifying(true);
        try {
            const result = await identifyUser(sanitized);
            if (result.error) {
                if (result.error === "user_not_found") {
                    setUserExists(false);
                } else {
                    setUserExists(null);
                }
                setError(result.error === "service_unavailable" ? "Auth service is unavailable. Please try again later." : result.error);
                return;
            }
            setUserExists(result.exists);
            setAuthMethod(result.authMethod);
            setIsBlocked(result.isBlocked);
            if (result.isBlocked) setError("Аккаунт временно заблокирован");

            // Focus password field if found
            if (result.exists && result.authMethod === "password") {
                setTimeout(() => passwordInputRef.current?.focus(), 100);
            }
        } catch (err) {
            console.error("Identify failed:", err);
        } finally {
            setIsIdentifying(false);
        }
    }, [powVerified]);

    const handleIdentifierChange = (rawValue: string) => {
        let value = sanitizeInput(rawValue);

        // Detect regional phone patterns (starts with 87 or 77)
        const digitsOnly = value.replace(/\D/g, "");
        if (digitsOnly.startsWith("87") || digitsOnly.startsWith("77")) {
            let cleaned = digitsOnly;
            if (cleaned.startsWith("87")) cleaned = "7" + cleaned.slice(1);

            // Apply Mask
            if (cleaned.length > 0) {
                if (cleaned.length <= 1) value = `+${cleaned}`;
                else if (cleaned.length <= 4) value = `+${cleaned.slice(0, 1)} (${cleaned.slice(1)}`;
                else if (cleaned.length <= 7) value = `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4)}`;
                else if (cleaned.length <= 9) value = `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
                else value = `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)} ${cleaned.slice(7, 9)} ${cleaned.slice(9, 11)}`;
            }
        }

        setIdentifier(value);
        setError("");

        // Reset state
        setUserExists(null);
        setPassword("");

        // Clear existing timer
        if (identifyTimerRef.current) clearTimeout(identifyTimerRef.current);

        // Set new debounce timer
        identifyTimerRef.current = setTimeout(() => {
            performIdentify(value);
        }, 500);
    };

    const handleIdentifierBlur = () => {
        if (identifyTimerRef.current) clearTimeout(identifyTimerRef.current);
        performIdentify(identifier);
    };

    // Cleanup timer on unmount
    useEffect(() => {
        return () => {
            if (identifyTimerRef.current) clearTimeout(identifyTimerRef.current);
        };
    }, []);

    return {
        identifier,
        setIdentifier,
        password,
        setPassword,
        isIdentifying,
        userExists,
        authMethod,
        isBlocked,
        error,
        setError,
        handleIdentifierChange,
        handleIdentifierBlur,
        isIdentifierComplete,
        identifierValidation,
        passwordInputRef
    };
};
