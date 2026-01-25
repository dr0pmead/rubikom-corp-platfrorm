"use client";

import * as React from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { Loader } from "./loader";
import { Avatar } from "./avatar";

export interface SelectOption<T = string> {
    value: T;
    label: string;
    icon?: React.ReactNode;
    avatar?: string; // Avatar URL for user selections
    disabled?: boolean;
    metadata?: unknown;
}

export interface SelectProps<T = string> {
    // Data
    options: Array<SelectOption<T> | string | number>;
    value?: T | T[];
    onChange?: (value: T | T[]) => void;
    defaultValue?: T | T[];

    // Behavior
    multiple?: boolean;
    searchable?: boolean;
    clearable?: boolean;
    disabled?: boolean;
    loading?: boolean;

    // Display
    placeholder?: string;
    emptyMessage?: string;
    renderOption?: (option: SelectOption<T>) => React.ReactNode;
    renderValue?: (value: T, option?: SelectOption<T>) => React.ReactNode;

    // Styling
    className?: string;
    maxHeight?: number;
}

export function Select<T = string>({
    options: rawOptions,
    value: controlledValue,
    onChange,
    defaultValue,
    multiple = false,
    searchable = false,
    clearable = true,
    disabled = false,
    loading = false,
    placeholder = "Выберите...",
    emptyMessage = "Ничего не найдено",
    renderOption,
    renderValue,
    className,
    maxHeight = 300,
}: SelectProps<T>) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [internalValue, setInternalValue] = React.useState<T | T[]>(
        defaultValue ?? (multiple ? [] : ("" as T))
    );
    const containerRef = React.useRef<HTMLDivElement>(null);
    const searchInputRef = React.useRef<HTMLInputElement>(null);

    // Normalize options to SelectOption format
    const options: SelectOption<T>[] = React.useMemo(() => {
        return rawOptions.map((opt) =>
            typeof opt === "string" || typeof opt === "number"
                ? ({ value: opt as T, label: String(opt) } as SelectOption<T>)
                : (opt as SelectOption<T>)
        );
    }, [rawOptions]);

    // Use controlled or internal value
    const value = controlledValue !== undefined ? controlledValue : internalValue;
    const setValue = (newValue: T | T[]) => {
        if (controlledValue === undefined) {
            setInternalValue(newValue);
        }
        onChange?.(newValue);
    };

    // Filter options based on search
    const filteredOptions = React.useMemo(() => {
        if (!searchQuery) return options;
        return options.filter((opt) =>
            opt.label.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [options, searchQuery]);

    // Handle option selection
    const handleSelect = (option: SelectOption<T>) => {
        if (option.disabled) return;

        if (multiple) {
            const currentValues = (value as T[]) || [];
            const isSelected = currentValues.some((v) => v === option.value);
            const newValue = isSelected
                ? currentValues.filter((v) => v !== option.value)
                : [...currentValues, option.value];
            setValue(newValue);
        } else {
            setValue(option.value);
            setIsOpen(false);
        }
        setSearchQuery("");
    };

    // Handle clear
    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        setValue(multiple ? [] : ("" as T));
        setSearchQuery("");
    };

    // Handle remove chip (multi-select)
    const handleRemoveChip = (valueToRemove: T, e: React.MouseEvent) => {
        e.stopPropagation();
        if (multiple) {
            const currentValues = (value as T[]) || [];
            setValue(currentValues.filter((v) => v !== valueToRemove));
        }
    };

    // Get selected options
    const selectedOptions = React.useMemo(() => {
        if (multiple) {
            const values = (value as T[]) || [];
            return options.filter((opt) => values.includes(opt.value));
        } else {
            return options.filter((opt) => opt.value === value);
        }
    }, [value, options, multiple]);

    // Close on outside click
    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Focus search input when opened
    React.useEffect(() => {
        if (isOpen && searchable && searchInputRef.current) {
            searchInputRef.current.focus();
        }
    }, [isOpen, searchable]);

    const hasValue = multiple
        ? ((value as T[]) || []).length > 0
        : value !== "" && value !== null && value !== undefined;

    return (
        <div ref={containerRef} className={cn("relative w-full", className)}>
            {/* Trigger */}
            <button
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={cn(
                    "relative z-50 min-w-[8rem] overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    isOpen && "ring-2 ring-ring ring-offset-2 ring-offset-background"
                )}
            >
                <div className="flex flex-1 flex-wrap items-center gap-1 overflow-hidden">
                    {loading ? (
                        <Loader size="xs" color="muted" />
                    ) : hasValue ? (
                        multiple ? (
                            <AnimatePresence mode="popLayout">
                                {selectedOptions.map((opt) => (
                                    <motion.div
                                        key={String(opt.value)}
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0, opacity: 0 }}
                                        transition={{
                                            duration: 0.15,
                                            ease: [0.4, 0, 0.2, 1],
                                        }}
                                    >
                                        <Badge
                                            variant="secondary"
                                            className="gap-1.5 pr-1 pl-1.5"
                                        >
                                            {opt.avatar && (
                                                <Avatar
                                                    src={opt.avatar}
                                                    alt={opt.label}
                                                    fallback={opt.label}
                                                    size="xs"
                                                />
                                            )}
                                            <span className="text-xs">
                                                {renderValue ? renderValue(opt.value, opt) : opt.label}
                                            </span>
                                            <div
                                                onClick={(e) => handleRemoveChip(opt.value, e)}
                                                className="rounded-sm hover:bg-muted p-0.5 transition-colors cursor-pointer"
                                            >
                                                <X className="h-3 w-3" />
                                            </div>
                                        </Badge>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        ) : (
                            <span className="truncate flex items-center gap-2">
                                {selectedOptions[0]?.avatar && (
                                    <Avatar
                                        src={selectedOptions[0].avatar}
                                        alt={selectedOptions[0].label}
                                        fallback={selectedOptions[0].label}
                                        size="xs"
                                    />
                                )}
                                {renderValue
                                    ? renderValue(value as T, selectedOptions[0])
                                    : selectedOptions[0]?.label || placeholder}
                            </span>
                        )
                    ) : (
                        <span className="text-muted-foreground truncate">{placeholder}</span>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    {clearable && hasValue && !disabled && (
                        <div
                            onClick={handleClear}
                            className="rounded-sm hover:bg-muted p-0.5 cursor-pointer"
                        >
                            <X className="h-4 w-4" />
                        </div>
                    )}
                    <ChevronDown
                        className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform",
                            isOpen && "rotate-180"
                        )}
                    />
                </div>
            </button>

            {/* Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.15 }}
                        className={cn(
                            "absolute z-50 mt-1 w-full rounded-md border border-border bg-surface shadow-lg",
                            "overflow-hidden"
                        )}
                    >
                        {/* Search */}
                        {searchable && (
                            <div className="border-b border-border p-2">
                                <div className="relative">
                                    <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Поиск..."
                                        className={cn(
                                            "h-8 w-full rounded-md border border-border bg-background pl-8 pr-3 text-sm",
                                            "focus:outline-none focus:ring-2 focus:ring-ring"
                                        )}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Options */}
                        <div
                            className="overflow-y-auto py-1"
                            style={{ maxHeight: `${maxHeight}px` }}
                        >
                            {filteredOptions.length === 0 ? (
                                <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                                    {emptyMessage}
                                </div>
                            ) : (
                                filteredOptions.map((option) => {
                                    const isSelected = multiple
                                        ? ((value as T[]) || []).includes(option.value)
                                        : value === option.value;

                                    return (
                                        <button
                                            key={String(option.value)}
                                            type="button"
                                            onClick={() => handleSelect(option)}
                                            disabled={option.disabled}
                                            className={cn(
                                                "flex w-full items-center gap-2 px-3 py-2 text-sm text-left",
                                                "hover:bg-surface-hover transition-colors duration-75 cursor-pointer",
                                                "disabled:cursor-not-allowed disabled:opacity-50",
                                                isSelected && "bg-surface-hover"
                                            )}
                                        >
                                            {multiple && (
                                                <div
                                                    className={cn(
                                                        "flex h-4 w-4 items-center justify-center rounded border border-border",
                                                        isSelected && "bg-brand-red border-brand-red"
                                                    )}
                                                >
                                                    {isSelected && <Check className="h-3 w-3 text-white" />}
                                                </div>
                                            )}
                                            {option.avatar && (
                                                <Avatar
                                                    src={option.avatar}
                                                    alt={option.label}
                                                    fallback={option.label}
                                                    size="xs"
                                                />
                                            )}
                                            {option.icon && <span className="shrink-0">{option.icon}</span>}
                                            <span className="flex-1 truncate">
                                                {renderOption ? renderOption(option) : option.label}
                                            </span>
                                            {!multiple && isSelected && (
                                                <Check className="h-4 w-4 text-brand-red" />
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
