"use client";

import { forwardRef, useState } from "react";
import type { TextAreaProps } from "@gravity-ui/uikit";
import { TextArea as GravityTextArea } from "@gravity-ui/uikit";
import { motion } from "framer-motion";
import { RPLUS_MOTION_SPRING } from "./motion";
import styles from "./Input.module.css";

type CustomTextAreaProps = TextAreaProps & {
    className?: string;
    label?: string;
    description?: string;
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
        <motion.div
            className={`${styles.root} ${disabled ? styles.disabled : ""} ${!label && !description ? (className ?? "") : ""}`}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            animate={{
                ["--rplus-input-bg" as never]: bg,
            }}
            transition={RPLUS_MOTION_SPRING}
        >
            <GravityTextArea
                ref={ref}
                {...props}
                value={value}
                onUpdate={onUpdate}
                disabled={disabled}
                onFocus={(event) => {
                    setIsFocused(true);
                    onFocus?.(event);
                }}
                onBlur={(event) => {
                    setIsFocused(false);
                    onBlur?.(event);
                }}
                onMouseEnter={onMouseEnter}
                onMouseLeave={onMouseLeave}
            />
        </motion.div>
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
