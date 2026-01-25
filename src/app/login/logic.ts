import { useRef, useMemo } from "react";

export type AuthStep =
    | "identifier"
    | "otp"
    | "sys_change_password"
    | "sys_setup_email"
    | "sys_setup_2fa"
    | "sys_enter_totp"
    | "sys_recovery";

export const generateSystemPassword = (length = 12) => {
    const lower = "abcdefghijkmnpqrstuvwxyz";
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const digits = "23456789";
    const symbols = "@#$%&*-_+=?";
    const all = `${lower}${upper}${digits}${symbols}`;

    const pick = (alphabet: string) => {
        const array = new Uint32Array(1);
        crypto.getRandomValues(array);
        return alphabet[array[0] % alphabet.length];
    };

    const chars: string[] = [pick(lower), pick(upper), pick(digits), pick(symbols)];
    while (chars.length < length) chars.push(pick(all));

    // Fisher–Yates shuffle
    for (let i = chars.length - 1; i > 0; i--) {
        const array = new Uint32Array(1);
        crypto.getRandomValues(array);
        const j = array[0] % (i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join("");
};

export const useSysPasswordRules = (sysNewPassword: string, sysNewPasswordConfirm: string) => {
    return useMemo(() => {
        const value = sysNewPassword;
        const lengthOk = value.length >= 12;
        const hasUpper = /[A-Z]/.test(value);
        const hasLower = /[a-z]/.test(value);
        const hasDigit = /\d/.test(value);
        const hasSymbol = /[^A-Za-z0-9]/.test(value);
        const matches =
            sysNewPasswordConfirm.length === 0
                ? null
                : value.length > 0 && value === sysNewPasswordConfirm;

        return {
            lengthOk,
            hasUpper,
            hasLower,
            hasDigit,
            hasSymbol,
            matches,
            canSubmit:
                lengthOk &&
                hasUpper &&
                hasLower &&
                hasDigit &&
                hasSymbol &&
                sysNewPasswordConfirm.length > 0 &&
                value.length > 0 &&
                value === sysNewPasswordConfirm,
        };
    }, [sysNewPassword, sysNewPasswordConfirm]);
};

export const useSysLoginRules = (sysNewLogin: string) => {
    return useMemo(() => {
        const raw = sysNewLogin.trim();
        const value = raw.toLowerCase();
        const ok = /^[a-z0-9._-]{3,64}$/.test(value);
        return { value, ok };
    }, [sysNewLogin]);
};

export const useSysEmailRules = (sysNewRecoveryEmail: string) => {
    return useMemo(() => {
        const value = sysNewRecoveryEmail.trim();
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        return { value, ok };
    }, [sysNewRecoveryEmail]);
};

export const useSysInputBorderStyle = (value: string, isValid: boolean | null | undefined) => {
    return useMemo(() => {
        if (!value) return undefined;
        // If isValid is null/undefined (for matches mainly), treat as no color? Logic says if checks are booleans.
        // In original code: const borderColor = sysPasswordRules.lengthOk ? success : danger;
        // Let's assume strict boolean input usually.
        const borderColor = isValid ? "var(--g-color-line-success)" : "var(--g-color-line-danger)";
        return {
            ["--g-text-input-border-color" as any]: borderColor,
            ["--g-text-input-border-color-hover" as any]: borderColor,
            ["--g-text-input-border-color-active" as any]: borderColor,
            ["--g-text-input-focus-outline-color" as any]: borderColor,
        } as React.CSSProperties;
    }, [value, isValid]);
};
