"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader } from "./loader";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-all duration-200 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
    {
        variants: {
            variant: {
                default:
                    "bg-[#8B1A24] text-white/90 hover:bg-[#7A161F] shadow-none",
                destructive:
                    "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-none",
                pale:
                    "bg-primary/5 text-primary/70 border border-primary/10 hover:bg-primary/10",
                outline:
                    "border border-border bg-card hover:bg-surface-hover text-foreground/80",
                secondary:
                    "bg-secondary text-secondary-foreground hover:bg-surface-hover border border-border",
                ghost: "hover:bg-foreground/[0.04] text-foreground/60 hover:text-foreground",
                link: "text-primary underline-offset-4 hover:underline",
            },
            size: {
                default: "h-[32px] px-5 text-[12px] font-medium tracking-tight",
                sm: "h-7 px-3 text-[10px]",
                lg: "h-10 px-6 text-sm",
                icon: "h-8 w-8",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean;
    loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, loading = false, children, disabled, ...props }, ref) => {
        const Comp = asChild ? Slot : "button";

        return (
            <Comp
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                disabled={disabled || loading}
                {...props}
            >
                {loading && (
                    <Loader
                        size="sm"
                        color={variant === "default" || variant === "destructive" ? "white" : "primary"}
                    />
                )}
                <span className={cn(loading && "opacity-0")}>{children}</span>
            </Comp>
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };
