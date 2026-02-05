"use client";

import { ReactNode } from "react";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
    SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/rplus-ui/Button";
import { useTranslation } from "@/components/providers/i18n-provider";

interface PageDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    onSave?: () => void;
    isSaving?: boolean;
    onDelete?: () => void;
    isDeleting?: boolean;
    isLoading?: boolean;
    children: ReactNode;
    actions?: ReactNode; // Extra actions (like "Manage Fields" etc)
    width?: "sm" | "md" | "lg" | "xl" | "full";
}

const WIDTH_CLASSES = {
    sm: "sm:max-w-sm",
    md: "sm:max-w-md",
    lg: "sm:max-w-lg", // Default
    xl: "sm:max-w-xl",
    full: "sm:max-w-full",
};

export function PageDrawer({
    open,
    onOpenChange,
    title,
    description,
    onSave,
    isSaving,
    onDelete,
    isDeleting,
    isLoading,
    children,
    actions,
    width = "lg",
}: PageDrawerProps) {
    const { text } = useTranslation();

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className={`${WIDTH_CLASSES[width]} w-full flex flex-col p-0 gap-0 border-l border-border bg-card`}>
                {/* Header */}
                <SheetHeader className="px-6 py-4 border-b border-border bg-muted/10 shrink-0">
                    <SheetTitle className="text-xl">{title}</SheetTitle>
                    {description && <SheetDescription>{description}</SheetDescription>}
                </SheetHeader>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-full text-muted-foreground animate-pulse">
                            {text("common", "loading")}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-6 ">
                            {children}
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                {(onSave || onDelete || actions) && (
                    <SheetFooter className="px-6 py-4 border-t border-border bg-muted/10 shrink-0 flex flex-col-reverse sm:flex-row sm:items-center gap-2">
                        {onDelete && (
                            <div className="mr-auto">
                                <Button
                                    view="outlined"
                                    className="text-destructive border-transparent hover:bg-destructive/10"
                                    onClick={onDelete}
                                    disabled={isDeleting || isSaving}
                                >
                                    {isDeleting ? text("common", "deleting") : text("common", "delete")}
                                </Button>
                            </div>
                        )}

                        <div className="flex items-center gap-2">
                            {actions}
                            {onSave && (
                                <>
                                    <Button view="flat" onClick={() => onOpenChange(false)} disabled={isSaving}>
                                        {text("common", "cancel")}
                                    </Button>
                                    <Button view="action" onClick={onSave} disabled={isSaving || isLoading} loading={isSaving}>
                                        {isSaving ? text("common", "saving") : text("common", "save")}
                                    </Button>
                                </>
                            )}
                        </div>
                    </SheetFooter>
                )}
            </SheetContent>
        </Sheet>
    );
}
