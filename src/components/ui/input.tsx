import * as React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface InputProps
    extends React.InputHTMLAttributes<HTMLInputElement> {
    isLoading?: boolean;
    suffixIcon?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, type, isLoading, suffixIcon, ...props }, ref) => {
        return (
            <div className="relative w-full">
                <input
                    type={type}
                    className={cn(
                        "flex h-[34px] w-full rounded-lg border border-border bg-muted px-3 py-1 text-[13px] text-foreground placeholder:text-foreground-subtle focus-visible:outline-none focus-visible:border-white/10 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-surface-hover",
                        (isLoading || suffixIcon) && "pr-9",
                        className
                    )}
                    ref={ref}
                    {...props}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                    {isLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-foreground/40" />
                    ) : (
                        suffixIcon
                    )}
                </div>
            </div>
        );
    }
);
Input.displayName = "Input";

export { Input };
