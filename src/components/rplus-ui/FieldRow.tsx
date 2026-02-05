import React from "react";
import { cn } from "@/lib/utils";

interface FieldRowProps {
    label: string;
    required?: boolean;
    children: React.ReactNode;
    className?: string;
    description?: string;
}

export function FieldRow({ label, required, children, className, description }: FieldRowProps) {
    return (
        <div className={cn("flex flex-col md:flex-row md:items-start gap-6 py-2 last:mb-0", className)}>
            <div className="w-full md:w-[200px] shrink-0 pt-2 md:text-right">
                <div className="text-[13px] font-medium text-foreground/80">
                    {label} {required && <span className="text-red-500">*</span>}
                </div>
                {description && <div className="text-[12px] text-muted-foreground mt-0.5">{description}</div>}
            </div>
            <div className="flex-1 w-full max-w-[500px]">
                {children}
            </div>
        </div>
    );
}
