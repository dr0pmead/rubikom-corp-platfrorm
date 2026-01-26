import React from "react";
import { Button, Checkbox } from "@gravity-ui/uikit";
import { MotionDialog, MotionDialogContent, MotionDialogDescription, MotionDialogHeader, MotionDialogTitle } from "@/components/ui/motion-dialog";

interface ColumnConfig {
    id: string;
    name: string;
}

interface TableSettingsDialogProps {
    open: boolean;
    onClose: () => void;
    allColumns: ColumnConfig[];
    visibleIds: string[];
    onChange: (ids: string[]) => void;
}

export function TableSettingsDialog({
    open,
    onClose,
    allColumns,
    visibleIds,
    onChange,
}: TableSettingsDialogProps) {
    const toggleColumn = (id: string, checked: boolean) => {
        if (checked) {
            onChange([...visibleIds, id]);
        } else {
            // Ensure at least one column remains
            if (visibleIds.length === 1 && visibleIds.includes(id)) return;
            onChange(visibleIds.filter((v) => v !== id));
        }
    };

    return (
        <MotionDialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
            <MotionDialogContent className="max-w-[800px] flex flex-col p-0 rounded-2xl bg-background border border-border shadow-2xl overflow-hidden outline-none">

                {/* Header */}
                <div className="flex-none px-6 py-5 border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0 z-10">
                    <MotionDialogHeader className="space-y-1">
                        <MotionDialogTitle className="text-xl font-bold tracking-tight">Настройка таблицы</MotionDialogTitle>
                        <MotionDialogDescription className="text-sm text-muted-foreground/80">
                            Выберите колонки, которые вы хотите видеть в таблице.
                        </MotionDialogDescription>
                    </MotionDialogHeader>
                </div>

                {/* Content */}
                <div className="p-6">
                    <div className="grid grid-cols-3 gap-3">
                        {allColumns.map((col) => {
                            const isVisible = visibleIds.includes(col.id);
                            return (
                                <Button
                                    key={col.id}
                                    view={isVisible ? "normal" : "outlined"}
                                    size="l"
                                    width="max"
                                    className="justify-start gap-2.5 px-3"
                                    onClick={() => toggleColumn(col.id, !isVisible)}
                                >
                                    <Checkbox
                                        size="l"
                                        checked={isVisible}
                                        className="pointer-events-none"
                                    />
                                    <span className="truncate">{col.name}</span>
                                </Button>
                            );
                        })}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex-none p-5 border-t border-border/40 bg-background/90 backdrop-blur-md flex justify-end items-center">
                    <Button view="action" size="l" onClick={onClose}>
                        Готово
                    </Button>
                </div>
            </MotionDialogContent>
        </MotionDialog>
    );
}
