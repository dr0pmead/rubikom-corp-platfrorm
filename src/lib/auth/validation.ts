// Validation utilities for login identifiers

export type IdentifierType = "phone" | "email" | "login";

export interface ValidationResult {
    isValid: boolean;
    type: IdentifierType | null;
    error?: string;
}

// Regex patterns - strict validation
const PHONE_REGEX = /^\+7\s?\(?\d{3}\)?\s?\d{3}[-\s]?\d{2}[-\s]?\d{2}$/; // +7 (777) 777 77 77
const EMAIL_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/; // example@example.com
const LOGIN_REGEX = /^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/; // Only Latin, starts with letter, 3-20 chars

/**
 * Sanitize input to prevent injections
 */
export function sanitizeInput(value: string): string {
    // Remove any HTML tags, scripts, and dangerous characters
    return value
        .replace(/<[^>]*>/g, "") // Remove HTML tags
        .replace(/[<>'"`;()]/g, "") // Remove dangerous characters
        .trim();
}

/**
 * Determine the type of identifier (phone, email, or login)
 */
export function detectIdentifierType(value: string): IdentifierType | null {
    const sanitized = sanitizeInput(value);

    if (!sanitized) return null;

    // Check for phone (starts with +7 or 7 or 8)
    if (/^[\+]?[78]/.test(sanitized)) {
        return "phone";
    }

    // Check for email (contains @)
    if (sanitized.includes("@")) {
        return "email";
    }

    // Otherwise, it's a login
    return "login";
}

/**
 * Validate phone number (Russian format)
 */
export function validatePhone(value: string): boolean {
    const cleaned = value.replace(/\D/g, "");
    // Must be exactly 11 digits starting with 7 or 8
    return cleaned.length === 11 && /^[78]/.test(cleaned);
}

/**
 * Validate email (strict)
 */
export function validateEmail(value: string): boolean {
    const sanitized = sanitizeInput(value);
    return EMAIL_REGEX.test(sanitized);
}

/**
 * Validate login (only Latin letters, numbers, _, -)
 */
export function validateLogin(value: string): boolean {
    const sanitized = sanitizeInput(value);
    return LOGIN_REGEX.test(sanitized);
}

/**
 * Validate identifier based on detected type
 */
export function validateIdentifier(value: string): ValidationResult {
    const sanitized = sanitizeInput(value);

    if (!sanitized) {
        return {
            isValid: false,
            type: null,
            error: "Поле не может быть пустым",
        };
    }

    const type = detectIdentifierType(sanitized);

    if (!type) {
        return {
            isValid: false,
            type: null,
            error: "Неверный формат",
        };
    }

    let isValid = false;
    let error: string | undefined;

    switch (type) {
        case "phone":
            isValid = validatePhone(sanitized);
            if (!isValid) {
                error = "Формат: +7 (777) 777 77 77";
            }
            break;
        case "email":
            isValid = validateEmail(sanitized);
            if (!isValid) {
                error = "Формат: example@example.com";
            }
            break;
        case "login":
            isValid = validateLogin(sanitized);
            if (!isValid) {
                error = "Только латиница, 3-20 символов, начинается с буквы";
            }
            break;
    }

    return { isValid, type, error };
}

/**
 * Format phone number for display
 */
export function formatPhone(value: string): string {
    const cleaned = value.replace(/\D/g, "");

    if (cleaned.length === 0) return "";

    // Format as +7 (777) 777 77 77
    if (cleaned.length <= 1) return `+${cleaned}`;
    if (cleaned.length <= 4) return `+${cleaned.slice(0, 1)} (${cleaned.slice(1)}`;
    if (cleaned.length <= 7) return `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4)}`;
    if (cleaned.length <= 9) return `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
    return `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)} ${cleaned.slice(7, 9)} ${cleaned.slice(9, 11)}`;
}

/**
 * Get placeholder text based on detected type
 */
export function getPlaceholder(type: IdentifierType | null): string {
    switch (type) {
        case "phone":
            return "+7 (777) 777 77 77";
        case "email":
            return "example@example.com";
        case "login":
            return "username";
        default:
            return "Телефон, email или логин";
    }
}

/**
 * Get phone mask
 */
export function getPhoneMask(): string {
    return "+7 (999) 999 99 99";
}
