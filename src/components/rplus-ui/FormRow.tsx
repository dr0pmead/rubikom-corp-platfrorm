import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FormRowProps {
    label: string;
    required?: boolean;
    description?: string;
    children: ReactNode;
    className?: string;
    align?: "top" | "center";
    layout?: "horizontal" | "vertical";
}

export function FormRow({
    label,
    required,
    description,
    children,
    className,
    align = "center",
    layout = "horizontal"
}: FormRowProps) {
    if (layout === "vertical") {
        return (
            <div className={cn("flex flex-col gap-2 w-full", className)}>
                <div className="flex flex-col gap-0.5">
                    <div className="text-sm font-medium text-foreground">
                        {label}
                        {required && <span className="text-destructive ml-0.5">*</span>}
                    </div>
                    {description && (
                        <div className="text-xs text-muted-foreground">
                            {description}
                        </div>
                    )}
                </div>
                <div className="w-full">
                    {children}
                </div>
            </div>
        );
    }

    return (
        <div className={cn(
            "grid grid-cols-[240px_1fr] gap-4 w-full",
            align === "center" ? "items-center" : "items-start",
            className
        )}>
            <div className="text-right">
                <div className="text-sm font-medium text-foreground">
                    {label}
                    {required && <span className="text-destructive ml-0.5">*</span>}
                </div>
                {description && (
                    <div className="text-xs text-muted-foreground mt-1 max-w-[200px] ml-auto">
                        {description}
                    </div>
                )}
            </div>
            <div className="min-w-0 max-w-xl">
                {children}
            </div>
        </div>
    );
}
