"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";
import { RPLUS_MOTION_SPRING } from "@/components/rplus-ui/motion";

const MONTH_NAMES = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
];

interface YearSelectProps {
    value: number;
    onChange: (year: number) => void;
    min?: number;
    max?: number;
    size?: "s" | "m" | "l";
    className?: string;
    disabled?: boolean;
    placeholder?: string;
}

interface MonthSelectProps {
    value: number | null; // null means "whole year"
    onChange: (month: number | null) => void;
    size?: "s" | "m" | "l";
    className?: string;
    disabled?: boolean;
    showAllYear?: boolean; // Show "All year" option
    allYearLabel?: string;
    placeholder?: string;
}

interface PeriodSelectProps {
    year: number;
    month: number | null;
    onYearChange: (year: number) => void;
    onMonthChange: (month: number | null) => void;
    minYear?: number;
    maxYear?: number;
    size?: "s" | "m" | "l";
    className?: string;
    disabled?: boolean;
    showAllYear?: boolean;
}

// Base dropdown component
function DateDropdown({
    open,
    setOpen,
    trigger,
    children,
    className,
}: {
    open: boolean;
    setOpen: (open: boolean) => void;
    trigger: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
            <PopoverPrimitive.Trigger asChild>
                {trigger}
            </PopoverPrimitive.Trigger>

            <AnimatePresence>
                {open && (
                    <PopoverPrimitive.Portal forceMount>
                        <PopoverPrimitive.Content asChild align="start" sideOffset={4} className={cn("z-50", className)}>
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: -2 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.98, y: -2 }}
                                transition={RPLUS_MOTION_SPRING}
                                className="overflow-hidden rounded-[8px] border border-border/60 bg-[var(--rplus-input-bg-base)] shadow-xl"
                            >
                                {children}
                            </motion.div>
                        </PopoverPrimitive.Content>
                    </PopoverPrimitive.Portal>
                )}
            </AnimatePresence>
        </PopoverPrimitive.Root>
    );
}

// Year Select Component
export function YearSelect({
    value,
    onChange,
    min = 2020,
    max = new Date().getFullYear() + 1,
    size = "l",
    className,
    disabled,
    placeholder = "Год",
}: YearSelectProps) {
    const [open, setOpen] = React.useState(false);
    const years = React.useMemo(() => {
        const result: number[] = [];
        for (let y = max; y >= min; y--) {
            result.push(y);
        }
        return result;
    }, [min, max]);

    const heightClass = size === "l" ? "h-9" : "h-8";

    return (
        <DateDropdown
            open={open}
            setOpen={setOpen}
            className="w-[100px]"
            trigger={
                <button
                    type="button"
                    disabled={disabled}
                    className={cn(
                        "group flex items-center justify-between whitespace-nowrap rounded-[8px] px-3 transition-colors",
                        "cursor-pointer",
                        "bg-[var(--rplus-input-bg-base)]",
                        "hover:bg-[var(--rplus-input-bg-hover)]",
                        "text-[var(--rplus-input-text)]",
                        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        "disabled:pointer-events-none disabled:opacity-50",
                        heightClass,
                        className
                    )}
                >
                    <span className="text-[13px] font-medium">
                        {value || placeholder}
                    </span>
                    <motion.div
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="ml-2 flex-shrink-0 text-muted-foreground group-hover:text-foreground"
                    >
                        <ChevronDown size={14} strokeWidth={2} />
                    </motion.div>
                </button>
            }
        >
            <div className="p-1 max-h-[280px] overflow-y-auto custom-scrollbar">
                {years.map((year) => {
                    const isSelected = year === value;
                    return (
                        <div
                            key={year}
                            onClick={() => {
                                onChange(year);
                                setOpen(false);
                            }}
                            className={cn(
                                "relative flex cursor-pointer select-none items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] outline-none transition-colors",
                                "text-[var(--rplus-input-text)]",
                                !isSelected && "hover:bg-[var(--rplus-input-bg-hover)]",
                                isSelected && "bg-[var(--rplus-input-bg-selected)]"
                            )}
                        >
                            <span className={cn(isSelected && "font-medium")}>{year}</span>
                            {isSelected && (
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className="flex items-center text-primary"
                                >
                                    <Check size={14} />
                                </motion.div>
                            )}
                        </div>
                    );
                })}
            </div>
        </DateDropdown>
    );
}

// Month Select Component
export function MonthSelect({
    value,
    onChange,
    size = "l",
    className,
    disabled,
    showAllYear = true,
    allYearLabel = "Весь год",
    placeholder = "Месяц",
}: MonthSelectProps) {
    const [open, setOpen] = React.useState(false);
    const heightClass = size === "l" ? "h-9" : "h-8";

    const displayValue = value === null
        ? allYearLabel
        : MONTH_NAMES[value - 1] || placeholder;

    return (
        <DateDropdown
            open={open}
            setOpen={setOpen}
            className="w-[140px]"
            trigger={
                <button
                    type="button"
                    disabled={disabled}
                    className={cn(
                        "group flex items-center justify-between whitespace-nowrap rounded-[8px] px-3 transition-colors",
                        "cursor-pointer",
                        "bg-[var(--rplus-input-bg-base)]",
                        "hover:bg-[var(--rplus-input-bg-hover)]",
                        "text-[var(--rplus-input-text)]",
                        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        "disabled:pointer-events-none disabled:opacity-50",
                        heightClass,
                        className
                    )}
                >
                    <span className="text-[13px] font-medium">
                        {displayValue}
                    </span>
                    <motion.div
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="ml-2 flex-shrink-0 text-muted-foreground group-hover:text-foreground"
                    >
                        <ChevronDown size={14} strokeWidth={2} />
                    </motion.div>
                </button>
            }
        >
            <div className="p-1 max-h-[320px] overflow-y-auto custom-scrollbar">
                {/* All year option */}
                {showAllYear && (
                    <div
                        onClick={() => {
                            onChange(null);
                            setOpen(false);
                        }}
                        className={cn(
                            "relative flex cursor-pointer select-none items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] outline-none transition-colors border-b border-border/40 mb-1",
                            "text-[var(--rplus-input-text)]",
                            value !== null && "hover:bg-[var(--rplus-input-bg-hover)]",
                            value === null && "bg-[var(--rplus-input-bg-selected)]"
                        )}
                    >
                        <span className={cn(value === null && "font-medium")}>{allYearLabel}</span>
                        {value === null && (
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="flex items-center text-primary"
                            >
                                <Check size={14} />
                            </motion.div>
                        )}
                    </div>
                )}

                {/* Month options */}
                {MONTH_NAMES.map((name, index) => {
                    const monthValue = index + 1;
                    const isSelected = value === monthValue;
                    return (
                        <div
                            key={monthValue}
                            onClick={() => {
                                onChange(monthValue);
                                setOpen(false);
                            }}
                            className={cn(
                                "relative flex cursor-pointer select-none items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] outline-none transition-colors",
                                "text-[var(--rplus-input-text)]",
                                !isSelected && "hover:bg-[var(--rplus-input-bg-hover)]",
                                isSelected && "bg-[var(--rplus-input-bg-selected)]"
                            )}
                        >
                            <span className={cn(isSelected && "font-medium")}>{name}</span>
                            {isSelected && (
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className="flex items-center text-primary"
                                >
                                    <Check size={14} />
                                </motion.div>
                            )}
                        </div>
                    );
                })}
            </div>
        </DateDropdown>
    );
}

// Combined Period Select (Year + Month in one row)
export function PeriodSelect({
    year,
    month,
    onYearChange,
    onMonthChange,
    minYear = 2020,
    maxYear = new Date().getFullYear() + 1,
    size = "l",
    className,
    disabled,
    showAllYear = true,
}: PeriodSelectProps) {
    return (
        <div className={cn("flex items-center gap-2", className)}>
            <YearSelect
                value={year}
                onChange={onYearChange}
                min={minYear}
                max={maxYear}
                size={size}
                disabled={disabled}
            />
            <MonthSelect
                value={month}
                onChange={onMonthChange}
                size={size}
                disabled={disabled}
                showAllYear={showAllYear}
            />
        </div>
    );
}
