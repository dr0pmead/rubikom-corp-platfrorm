"use client";

import { forwardRef, useState } from "react";
import type { TextAreaProps } from "@gravity-ui/uikit";
import { RPLUS_MOTION_SPRING } from "./motion";
import styles from "./Input.module.css";

type CustomTextAreaProps = TextAreaProps & {
    className?: string;
    label?: string;
    description?: string;
    onMouseEnter?: React.MouseEventHandler<HTMLElement>;
    onMouseLeave?: React.MouseEventHandler<HTMLElement>;
};

const BASE_BG = "var(--rplus-input-bg-base)";
const HOVER_BG = "var(--rplus-input-bg-hover)";
const FOCUS_BG = "var(--rplus-input-bg-focus)";

export const TextArea = forwardRef<HTMLTextAreaElement, CustomTextAreaProps>(function TextArea(
    {
        className,
        onFocus,
        onBlur,
        onMouseEnter,
        onMouseLeave,
        value,
        onUpdate,
        disabled,
        label,
        description,
        minRows,
        maxRows,
        autoComplete,
        ...props
    },
    ref,
) {
    const [isHovered, setIsHovered] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const bg = isFocused ? FOCUS_BG : isHovered ? HOVER_BG : BASE_BG;

    // We reuse styles.root from Input.module.css if possible, or replicate styling logic
    // Since TextArea usually needs height handling, we might just assume standard block behavior

    const content = (
        <div
            className={`${styles.root} ${disabled ? styles.disabled : ""} ${!label && !description ? (className ?? "") : ""}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                ["--rplus-input-bg" as string]: bg,
            }}
        >
            <textarea
                ref={ref}
                {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
                autoComplete={typeof autoComplete === 'boolean' ? (autoComplete ? 'on' : 'off') : autoComplete}
                value={value}
                onChange={(e) => onUpdate?.(e.target.value)}
                disabled={disabled}
                onFocus={(event) => {
                    setIsFocused(true);
                    onFocus?.(event);
                }}
                onBlur={(event) => {
                    setIsFocused(false);
                    onBlur?.(event);
                }}
                className="w-full h-full border-none outline-none resize-y text-sm font-medium p-3 rounded-[8px] bg-transparent"
                style={{
                    background: "var(--rplus-input-bg)",
                    color: "var(--rplus-input-text)"
                }}
            />
        </div>
    );

    if (!label && !description) return content;

    return (
        <div className={className}>
            {label && <label className="block text-[13px] font-medium text-muted-foreground mb-1.5 ml-1">{label}</label>}
            {content}
            {description && <p className="mt-2 text-[12px] text-muted-foreground ml-1">{description}</p>}
        </div>
    );
});
