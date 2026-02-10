"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

const MotionDialog = ({
    open,
    onOpenChange,
    children,
    ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) => (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} {...props}>
        <AnimatePresence>{open && children}</AnimatePresence>
    </DialogPrimitive.Root>
);

const MotionDialogContent = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
        containerClassName?: string;
    }
>(({ className, children, containerClassName, ...props }, ref) => {
    // Separate animation props from Radix props to avoid conflicts
    const radixProps = props as any;
    return (
        <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
                />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild>
                <motion.div
                    ref={ref}
                    initial={{ opacity: 0, scale: 0.95, y: "-48%", x: "-50%" }}
                    animate={{ opacity: 1, scale: 1, y: "-50%", x: "-50%" }}
                    exit={{ opacity: 0, scale: 0.95, y: "-48%", x: "-50%" }}
                    transition={{
                        duration: 0.2,
                        ease: "easeOut"
                    }}
                    className={cn(
                        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg gap-4 border border-border bg-card p-6 shadow-lg sm:rounded-lg",
                        className
                    )}

                >
                    {children}
                    <DialogPrimitive.Close className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-white/10 data-[state=open]:text-muted-foreground">
                        <X className="h-4 w-4" />
                        <span className="sr-only">Close</span>
                    </DialogPrimitive.Close>
                </motion.div>
            </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
    );
});
MotionDialogContent.displayName = "MotionDialogContent";

const MotionDialogHeader = ({
    className,
    ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
    <div
        className={cn(
            "flex flex-col space-y-1.5 text-center sm:text-left",
            className
        )}
        {...props}
    />
);
MotionDialogHeader.displayName = "MotionDialogHeader";

const MotionDialogTitle = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Title>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Title
        ref={ref}
        className={cn(
            "text-lg font-semibold leading-none tracking-tight",
            className
        )}
        {...props}
    />
));
MotionDialogTitle.displayName = DialogPrimitive.Title.displayName;

const MotionDialogDescription = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Description>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Description
        ref={ref}
        className={cn("text-sm text-muted-foreground", className)}
        {...props}
    />
));
MotionDialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
    MotionDialog,
    MotionDialogContent,
    MotionDialogHeader,
    MotionDialogTitle,
    MotionDialogDescription,
};
