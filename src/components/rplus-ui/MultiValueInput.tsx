"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { cn } from "@/lib/utils";

type SelectOption = { value: string; label: string };

interface MultiValueInputProps {
    values: Array<string | number>;
    onChange: (values: Array<string | number>) => void;
    options?: SelectOption[];
    inputType?: "text" | "number";
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

export function MultiValueInput({
    values,
    onChange,
    options,
    inputType = "text",
    placeholder,
    disabled,
    className,
}: MultiValueInputProps) {
    const [draft, setDraft] = useState("");
    const [selectValue, setSelectValue] = useState<string | undefined>(undefined);

    const valuesSet = useMemo(() => new Set(values.map((v) => String(v))), [values]);
    const labelByValue = useMemo(() => {
        const map = new Map<string, string>();
        options?.forEach((opt) => map.set(opt.value, opt.label));
        return map;
    }, [options]);

    const emit = (next: Array<string | number>) => {
        onChange(next);
    };

    const addValue = (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return;
        const parsed = inputType === "number" ? Number(trimmed) : trimmed;
        if (inputType === "number" && Number.isNaN(parsed)) return;
        const key = String(parsed);
        if (valuesSet.has(key)) return;
        emit([...values, parsed]);
    };

    const removeValue = (value: string | number) => {
        emit(values.filter((item) => String(item) !== String(value)));
    };

    return (
        <div className={cn("flex flex-col gap-2", className)}>
            {options && options.length > 0 ? (
                <Select
                    value={selectValue}
                    onValueChange={(val) => {
                        setSelectValue(val);
                        addValue(val);
                    }}
                    options={options}
                    disabled={disabled}
                    placeholder={placeholder}
                />
            ) : (
                <div className="flex items-center gap-2">
                    <Input
                        type={inputType}
                        value={draft}
                        onUpdate={setDraft}
                        disabled={disabled}
                        placeholder={placeholder}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                addValue(draft);
                                setDraft("");
                            }
                        }}
                    />
                    <button
                        type="button"
                        className={cn(
                            "h-9 rounded-[8px] px-3 text-[13px] font-medium border border-border/60",
                            "bg-[var(--rplus-input-bg-base)] hover:bg-[var(--rplus-input-bg-hover)]",
                            disabled && "opacity-50 pointer-events-none",
                        )}
                        onClick={() => {
                            addValue(draft);
                            setDraft("");
                        }}
                    >
                        Add
                    </button>
                </div>
            )}

            {values.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {values.map((value) => {
                        const key = String(value);
                        return (
                            <div
                                key={key}
                                className="flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium bg-[var(--rplus-input-bg-base)] border border-border/60"
                            >
                                <span className="truncate max-w-[220px]">
                                    {labelByValue.get(key) ?? key}
                                </span>
                                {!disabled && (
                                    <button
                                        type="button"
                                        className="text-muted-foreground hover:text-foreground"
                                        onClick={() => removeValue(value)}
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}