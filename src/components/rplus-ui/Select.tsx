"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";
import { RPLUS_MOTION_SPRING } from "@/components/rplus-ui/motion";

interface Option {
    value: string;
    label: string;
    count?: number; // Optional badge count
}

interface SelectProps {
    value?: string;
    onChange: (value: string) => void;
    options: Option[];
    placeholder?: string;
    size?: "s" | "m" | "l"; // Default: l (36px)
    className?: string;
    disabled?: boolean;
    label?: string;
    description?: string;
}

export function Select({
    value,
    onChange,
    options,
    placeholder = "Выберите...",
    size = "l",
    className,
    label,
    description,
    disabled
}: SelectProps) {
    const [open, setOpen] = React.useState(false);

    // Find selected label
    const selectedOption = options.find((o) => o.value === value);

    // Size map - assuming Gravity UI conventions roughly map to pixels
    // L = 36px height (Matches Gravity Button L)
    const heightClass = size === "l" ? "h-9" : "h-8";

    const content = (
        <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
            <PopoverPrimitive.Trigger asChild disabled={disabled}>
                <button
                    type="button"
                    className={cn(
                        "group flex w-full items-center justify-between whitespace-nowrap rounded-[8px] px-3 transition-colors",
                        "cursor-pointer",
                        "cursor-pointer",
                        // Using CSS Variables to match Global Input Theme exactly
                        "bg-[var(--rplus-input-bg-base)]",
                        "hover:bg-[var(--rplus-input-bg-hover)]",
                        "text-[var(--rplus-input-text)]",
                        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        "disabled:pointer-events-none disabled:opacity-50",
                        heightClass,
                        !label && !description ? className : ""
                    )}
                >
                    <span className={cn("text-[13px] font-medium truncate", !selectedOption && "text-muted-foreground")}>
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                    <motion.div
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="ml-2 flex-shrink-0 text-muted-foreground group-hover:text-foreground"
                    >
                        <ChevronDown size={14} strokeWidth={2} />
                    </motion.div>
                </button>
            </PopoverPrimitive.Trigger>

            <AnimatePresence>
                {open && (
                    <PopoverPrimitive.Portal forceMount>
                        <PopoverPrimitive.Content asChild align="start" sideOffset={4} className="z-50 w-[var(--radix-popover-trigger-width)]">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: -2 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.98, y: -2 }}
                                transition={RPLUS_MOTION_SPRING}
                                className="overflow-hidden rounded-[8px] border border-border/60 bg-[var(--rplus-input-bg-base)] shadow-xl"
                            >
                                <div className="p-1 max-h-[300px] overflow-y-auto custom-scrollbar">
                                    {options.map((option) => {
                                        const isSelected = option.value === value;
                                        return (
                                            <div
                                                key={option.value}
                                                onClick={() => {
                                                    onChange(option.value);
                                                    setOpen(false);
                                                }}
                                                className={cn(
                                                    "relative flex cursor-pointer select-none items-center justify-between rounded-[4px] px-2.5 py-1.5 text-[13px] outline-none transition-colors",
                                                    "text-[var(--rplus-input-text)]",
                                                    !isSelected && "hover:bg-[var(--rplus-input-bg-hover)]",
                                                    isSelected && "bg-[var(--rplus-input-bg-selected)] font-medium"
                                                )}
                                            >
                                                <span className="truncate">{option.label}</span>
                                                {isSelected && (
                                                    <motion.div
                                                        initial={{ scale: 0 }}
                                                        animate={{ scale: 1 }}
                                                        className="flex items-center text-primary" // Assuming primary color is appropriate here
                                                    >
                                                        <Check size={14} />
                                                    </motion.div>
                                                )}
                                            </div>
                                        );
                                    })}
                                    {options.length === 0 && (
                                        <div className="py-6 text-center text-xs text-muted-foreground">
                                            Нет данных
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        </PopoverPrimitive.Content>
                    </PopoverPrimitive.Portal>
                )}
            </AnimatePresence>
        </PopoverPrimitive.Root>
    );

    if (!label && !description) return content;

    return (
        <div className={className}>
            {label && <label className="block text-[13px] font-medium text-muted-foreground mb-1.5 ml-1">{label}</label>}
            {content}
            {description && <p className="mt-2 text-[12px] text-muted-foreground ml-1">{description}</p>}
        </div>
    );
}
