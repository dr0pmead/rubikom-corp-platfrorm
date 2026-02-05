"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, Search } from "lucide-react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";
import { RPLUS_MOTION_SPRING } from "@/components/rplus-ui/motion";

interface Option {
    value: string;
    label: string;
    sublabel?: string; // Secondary text (e.g., email)
    avatarUrl?: string | null; // Avatar image URL
    avatarInitials?: string; // Fallback initials for avatar
    count?: number; // Optional badge count
}

interface SelectProps {
    value?: string;
    onChange?: (value: string) => void;
    onValueChange?: (value: string) => void;
    options: Option[];
    placeholder?: string;
    size?: "s" | "m" | "l"; // Default: l (36px)
    className?: string;
    disabled?: boolean;
    label?: string;
    description?: string;
    searchable?: boolean; // Enable built-in search filter
    searchPlaceholder?: string;
    loading?: boolean; // Show loading state
}

export function Select({
    value,
    onChange,
    onValueChange,
    options,
    placeholder = "Выберите...",
    size = "l",
    className,
    label,
    description,
    disabled,
    searchable = false,
    searchPlaceholder = "Поиск...",
    loading = false,
}: SelectProps) {
    const [open, setOpen] = React.useState(false);
    const [search, setSearch] = React.useState("");
    const inputRef = React.useRef<HTMLInputElement>(null);

    // Find selected option
    const selectedOption = options.find((o) => o.value === value);

    // Filter options by search query
    const filteredOptions = React.useMemo(() => {
        if (!searchable || !search.trim()) return options;
        const q = search.toLowerCase();
        return options.filter(
            (o) =>
                o.label.toLowerCase().includes(q) ||
                o.sublabel?.toLowerCase().includes(q)
        );
    }, [options, search, searchable]);

    // Focus input when opened
    React.useEffect(() => {
        if (open && searchable && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 50);
        }
        if (!open) {
            setSearch("");
        }
    }, [open, searchable]);

    // Size map
    const heightClass = size === "l" ? "h-9" : "h-8";

    const content = (
        <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
            <PopoverPrimitive.Trigger asChild disabled={disabled}>
                <button
                    type="button"
                    className={cn(
                        "group flex w-full items-center justify-between whitespace-nowrap rounded-[8px] px-3 transition-colors",
                        "cursor-pointer",
                        "bg-[var(--rplus-input-bg-base)]",
                        "hover:bg-[var(--rplus-input-bg-hover)]",
                        "text-[var(--rplus-input-text)]",
                        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        "disabled:pointer-events-none disabled:opacity-50",
                        heightClass,
                        !label && !description ? className : ""
                    )}
                >
                    {/* Selected option display with avatar */}
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        {selectedOption?.avatarUrl || selectedOption?.avatarInitials ? (
                            <div className="h-6 w-6 rounded-full bg-[#3f3f46] flex items-center justify-center text-[10px] font-semibold text-[#a1a1aa] overflow-hidden flex-shrink-0">
                                {selectedOption.avatarUrl ? (
                                    <img src={selectedOption.avatarUrl} alt="" className="h-full w-full object-cover" />
                                ) : (
                                    selectedOption.avatarInitials
                                )}
                            </div>
                        ) : null}
                        <span className={cn("text-[13px] font-medium truncate", !selectedOption && "text-muted-foreground")}>
                            {selectedOption ? selectedOption.label : placeholder}
                        </span>
                    </div>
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
                                {/* Search input */}
                                {searchable && (
                                    <div className="p-2 border-b border-border/40">
                                        <div className="relative">
                                            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                ref={inputRef}
                                                type="text"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                                placeholder={searchPlaceholder}
                                                className="w-full h-8 pl-8 pr-3 text-[13px] rounded-[6px] bg-[var(--rplus-input-bg-hover)] text-[var(--rplus-input-text)] placeholder:text-muted-foreground outline-none"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Loading state */}
                                {loading ? (
                                    <div className="py-6 text-center text-xs text-muted-foreground">
                                        Загрузка...
                                    </div>
                                ) : (
                                    <div className="p-1 max-h-[280px] overflow-y-auto custom-scrollbar">
                                        {filteredOptions.map((option) => {
                                            const isSelected = option.value === value;
                                            return (
                                                <div
                                                    key={option.value}
                                                    onClick={() => {
                                                        onChange?.(option.value);
                                                        onValueChange?.(option.value);
                                                        setOpen(false);
                                                    }}
                                                    className={cn(
                                                        "relative flex cursor-pointer select-none items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-[13px] outline-none transition-colors",
                                                        "text-[var(--rplus-input-text)]",
                                                        !isSelected && "hover:bg-[var(--rplus-input-bg-hover)]",
                                                        isSelected && "bg-[var(--rplus-input-bg-selected)]"
                                                    )}
                                                >
                                                    {/* Avatar */}
                                                    {(option.avatarUrl !== undefined || option.avatarInitials) && (
                                                        <div className="h-8 w-8 rounded-full bg-[#3f3f46] flex items-center justify-center text-[11px] font-semibold text-[#a1a1aa] overflow-hidden flex-shrink-0">
                                                            {option.avatarUrl ? (
                                                                <img src={option.avatarUrl} alt="" className="h-full w-full object-cover" />
                                                            ) : (
                                                                option.avatarInitials || "?"
                                                            )}
                                                        </div>
                                                    )}

                                                    {/* Labels */}
                                                    <div className="flex-1 min-w-0">
                                                        <div className={cn("truncate", isSelected && "font-medium")}>
                                                            {option.label}
                                                        </div>
                                                        {option.sublabel && (
                                                            <div className="text-[11px] text-muted-foreground truncate">
                                                                {option.sublabel}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Check mark */}
                                                    {isSelected && (
                                                        <motion.div
                                                            initial={{ scale: 0 }}
                                                            animate={{ scale: 1 }}
                                                            className="flex items-center text-primary flex-shrink-0"
                                                        >
                                                            <Check size={14} />
                                                        </motion.div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        {filteredOptions.length === 0 && (
                                            <div className="py-6 text-center text-xs text-muted-foreground">
                                                {search ? "Не найдено" : "Нет данных"}
                                            </div>
                                        )}
                                    </div>
                                )}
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
