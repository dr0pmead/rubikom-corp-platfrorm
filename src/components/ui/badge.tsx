import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
    "inline-flex items-center rounded-[var(--ui-border-radius-2xs)] border px-1.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 tracking-tight",
    {
        variants: {
            variant: {
                primary:
                    "border-transparent bg-[var(--ui-color-accent-main-primary)] text-white hover:brightness-110",
                secondary:
                    "border-transparent bg-[var(--ui-color-bg-content-secondary)] text-foreground hover:bg-[var(--ui-color-bg-state-hover-default)]",
                success:
                    "border-transparent bg-[var(--ui-color-accent-main-success)] text-white",
                warning:
                    "border-transparent bg-[var(--ui-color-accent-main-warning)] text-white",
                alert:
                    "border-transparent bg-[var(--ui-color-accent-main-alert)] text-white",
                outline:
                    "border-[var(--ui-color-divider-accent)] text-foreground bg-transparent",
                dot:
                    "border-transparent bg-transparent text-foreground relative pl-4 before:content-[''] before:absolute before:left-1 before:top-1/2 before:-translate-y-1/2 before:w-2 before:h-2 before:rounded-full before:bg-[var(--ui-color-accent-main-primary)]",
            },
            size: {
                xss: "h-4 px-1 text-[9px]",
                xs: "h-5 px-1.5 text-[10px]",
                sm: "h-6 px-2 text-xs",
                md: "h-7 px-2.5 text-sm",
                lg: "h-8 px-3 text-base",
                xl: "h-9 px-4 text-base",
            }
        },
        defaultVariants: {
            variant: "primary",
            size: "sm",
        },
    }
);

export interface BadgeProps
    extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
    return (
        <div className={cn(badgeVariants({ variant }), className)} {...props} />
    );
}

export { Badge, badgeVariants };
