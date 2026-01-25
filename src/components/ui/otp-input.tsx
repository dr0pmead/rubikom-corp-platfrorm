"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * We are using 'input-otp' which is a headless OTP input component.
 * It handles the accessible focus management, pasting, and selection.
 * We just need to style it.
 *
 * Install via: npm install input-otp
 * (Assuming it's available or we simulate similar logic if we want pure custom.
 *  Wait, RPlus usually uses shadcn/ui which recommends input-otp.
 *  If not available, I will write a custom one. Given the constraint of 'Creating OtpInput',
 *  I will write a custom controlled one to ensure no extra deps unless requested/known).
 *
 * Update: Writing a custom robust hook-based one to avoid new heavy deps if possible,
 * OR using individual inputs. Let's make it robust with individual inputs + Refs.
 */

interface OtpInputProps {
    value: string;
    onChange: (value: string) => void;
    maxLength?: number;
    className?: string;
    onComplete?: (value: string) => void;
    disabled?: boolean;
    autoFocus?: boolean;
}

export function OtpInput({
    value,
    onChange,
    maxLength = 4,
    className,
    onComplete,
    disabled = false,
    autoFocus = true
}: OtpInputProps) {
    // Create array of refs
    const inputsRef = React.useRef<(HTMLInputElement | null)[]>([]);

    const focusInput = (index: number) => {
        const input = inputsRef.current[index];
        if (input) {
            requestAnimationFrame(() => {
                input.focus();
                input.setSelectionRange(0, 1);
            });
        }
    };

    const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        const newValue = value.split("");

        if (val.length > 1) {
            // Handle paste of multiple chars into one field case (safeguard)
            // But usually onPaste handles this. 
            // If user types fast or platform specific behavior:
            const pasted = val.slice(0, maxLength).replace(/\D/g, "");
            onChange(pasted);
            if (pasted.length === maxLength) {
                onComplete?.(pasted);
                inputsRef.current[maxLength - 1]?.focus();
                inputsRef.current[maxLength - 1]?.blur(); // Optional: blur on complete? Maybe keep focus.
            }
            return;
        }

        // Inserting a character
        if (val.length === 1) {
            const digit = val.replace(/\D/g, "");
            if (!digit)
                return;

            newValue[index] = digit;
            const finalStr = newValue.join("");
            onChange(finalStr);

            // Auto-advance
            if (index < maxLength - 1) {
                focusInput(index + 1);
            } else if (index === maxLength - 1) {
                // Done
                if (finalStr.length === maxLength) {
                    onComplete?.(finalStr);
                }
            }
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        // Backspace
        if (e.key === "Backspace") {
            e.preventDefault();
            const newValue = value.split("");

            if (newValue[index]) {
                // If current slot has value, delete it and keep focus
                newValue[index] = "";
                onChange(newValue.join(""));
            } else {
                // If current slot is empty, delete previous and move back
                if (index > 0) {
                    newValue[index - 1] = "";
                    onChange(newValue.join(""));
                    focusInput(index - 1);
                }
            }
        } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            if (index > 0) focusInput(index - 1);
        } else if (e.key === "ArrowRight") {
            e.preventDefault();
            if (index < maxLength - 1) focusInput(index + 1);
        } else if (e.key === "Delete") {
            e.preventDefault();
            const newValue = value.split("");
            newValue[index] = "";
            onChange(newValue.join(""));
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text/plain").slice(0, maxLength).replace(/\D/g, "");
        if (pastedData) {
            onChange(pastedData);
            if (pastedData.length === maxLength) {
                onComplete?.(pastedData);
                inputsRef.current[maxLength - 1]?.focus();
            } else {
                focusInput(Math.min(pastedData.length, maxLength - 1));
            }
        }
    };

    const handleBlur = (index: number, e: React.FocusEvent<HTMLInputElement>) => {
        // Prevent focus loss if clicking outside (on background)
        // If relatedTarget is null (body click) or not an interactive element, reclaim focus
        if (!e.relatedTarget) {
            // Re-focus the current input immediately
            requestAnimationFrame(() => {
                inputsRef.current[index]?.focus();
            });
        }
    };

    // Ensure value fits length
    const valueArray = React.useMemo(() => {
        const arr = value.split("").slice(0, maxLength);
        while (arr.length < maxLength) arr.push("");
        return arr;
    }, [value, maxLength]);

    // Auto-focus on mount
    React.useEffect(() => {
        if (autoFocus && !disabled) {
            // Small delay to ensure render
            const timer = setTimeout(() => {
                focusInput(0);
            }, 50);
            return () => clearTimeout(timer);
        }
    }, [autoFocus, disabled]);

    return (
        <div className={cn("flex justify-center", maxLength > 4 ? "gap-2" : "gap-3", className)}>
            {Array.from({ length: maxLength }).map((_, i) => (
                <div key={i} className="relative group">
                    <input
                        ref={(el) => { inputsRef.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={1}
                        value={valueArray[i]}
                        onChange={(e) => handleChange(i, e)}
                        onKeyDown={(e) => handleKeyDown(i, e)}
                        onPaste={handlePaste}
                        onFocus={(e) => e.target.select()}
                        onBlur={(e) => handleBlur(i, e)}
                        disabled={disabled}
                        className={cn(
                            "flex rounded-[16px] border-none bg-secondary/50 text-center font-bold text-foreground shadow-none transition-all outline-none caret-primary",
                            maxLength > 4 ? "h-[52px] w-[46px] text-lg" : "h-[52px] w-[52px] text-xl",
                            "focus:ring-0 focus:bg-secondary/70 focus:z-10",
                            "disabled:cursor-not-allowed disabled:opacity-50",
                            valueArray[i] ? "bg-secondary/70" : "text-transparent"
                        )}
                    />
                    {/* Dot Placeholder for empty state style - optional, skipping for now to keep clean input style requested */}
                </div>
            ))}
        </div>
    );
}
