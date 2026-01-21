"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 tracking-wide cursor-pointer",
    {
        variants: {
            variant: {
                primary:
                    "bg-brand-red text-white shadow-sm hover:bg-[var(--red-hover)] active:bg-[var(--red-active)]",
                secondary:
                    "bg-surface text-foreground border border-border shadow-sm hover:bg-surface-hover hover:border-[rgba(255,255,255,0.1)]",
                outline:
                    "border border-border text-foreground bg-transparent hover:bg-surface hover:border-[rgba(255,255,255,0.1)]",
                ghost:
                    "text-foreground hover:bg-surface",
                danger:
                    "bg-brand-red text-white shadow-sm hover:bg-[var(--red-hover)] active:bg-[var(--red-active)]",
            },
            size: {
                default: "h-9 px-5 py-2 text-sm",
                sm: "h-8 px-4 text-xs",
                lg: "h-10 px-6 text-base",
                icon: "h-9 w-9",
            },
        },
        defaultVariants: {
            variant: "primary",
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
        const Comp = asChild ? Slot : motion.button;

        return (
            <Comp
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                disabled={disabled || loading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                transition={{
                    duration: 0.15,
                    ease: "easeOut",
                }}
                {...props}
            >
                {loading && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {children}
            </Comp>
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };
