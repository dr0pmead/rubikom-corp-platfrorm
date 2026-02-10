"use client";

import { forwardRef, useMemo, useState } from "react";
import type { TextInputProps } from "@gravity-ui/uikit";
import { Icon, Loader, TextInput } from "@gravity-ui/uikit";
import { Xmark } from "@gravity-ui/icons";
import { motion } from "framer-motion";
import { RPLUS_MOTION_SPRING } from "./motion";
import styles from "./Input.module.css";

type InputProps = TextInputProps & {
  className?: string;
  leadingIcon?: any;
  trailingIcon?: any;
  clearable?: boolean;
  loading?: boolean;
  animateWidth?: { collapsed: number; expanded: number };
  label?: string;
  description?: string;
  onMouseEnter?: React.MouseEventHandler<HTMLElement>;
  onMouseLeave?: React.MouseEventHandler<HTMLElement>;
};

const BASE_BG = "var(--rplus-input-bg-base)";
const HOVER_BG = "var(--rplus-input-bg-hover)";
const FOCUS_BG = "var(--rplus-input-bg-focus)";

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    onFocus,
    onBlur,
    onMouseEnter,
    onMouseLeave,
    leadingIcon,
    trailingIcon,
    clearable,
    loading,
    animateWidth,
    startContent,
    endContent,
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

  const resolvedLeftContent = startContent ?? (leadingIcon ? <Icon data={leadingIcon} size={16} className="text-foreground/60" /> : undefined);

  const resolvedRightContent = useMemo(() => {
    const items: React.ReactNode[] = [];
    if (loading) {
      items.push(<Loader key="loading" size="s" />);
    }
    if (clearable && typeof value === "string" && value.length > 0 && !disabled) {
      items.push(
        <button
          key="clear"
          type="button"
          className={styles.iconButton}
          onClick={() => onUpdate?.("")}
          aria-label="Очистить"
        >
          <Icon data={Xmark} size={12} />
        </button>,
      );
    }
    if (trailingIcon) {
      items.push(<Icon key="trailing" data={trailingIcon} size={16} className="text-foreground/60" />);
    }
    if (endContent) {
      items.push(<span key="right">{endContent}</span>);
    }
    if (items.length === 0) return endContent;
    return <div className={styles.rightContent}>{items}</div>;
  }, [loading, clearable, value, disabled, trailingIcon, endContent, onUpdate]);

  const content = (
    <motion.div
      className={`${styles.root} ${disabled ? styles.disabled : ""} ${!label && !description ? (className ?? "") : ""}`}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      animate={{
        ["--rplus-input-bg" as never]: bg,
        width: animateWidth ? (isFocused || isHovered ? animateWidth.expanded : animateWidth.collapsed) : undefined,
      }}
      transition={RPLUS_MOTION_SPRING}
    >
      <TextInput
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
        startContent={resolvedLeftContent}
        endContent={resolvedRightContent}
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
