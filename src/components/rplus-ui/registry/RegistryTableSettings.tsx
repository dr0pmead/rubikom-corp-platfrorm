import React, { useState, useEffect } from "react";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { Button } from "@/components/rplus-ui/Button";
import {
    MotionDialog,
    MotionDialogContent,
    MotionDialogHeader,
    MotionDialogTitle,
} from "@/components/ui/motion-dialog";
import type { RegistryColumn } from "./types";

interface RegistryTableSettingsProps {
    open: boolean;
    onClose: () => void;
    columns: RegistryColumn[];
    visibleIds: string[];
    onChange: (ids: string[]) => void;
}

export function RegistryTableSettings({
    open,
    onClose,
    columns,
    visibleIds,
    onChange,
}: RegistryTableSettingsProps) {
    // Local state for draft changes
    const [localVisible, setLocalVisible] = useState<string[]>(visibleIds);

    // Sync local state when dialog opens
    useEffect(() => {
        if (open) {
            setLocalVisible(visibleIds);
        }
    }, [open, visibleIds]);

    const handleToggle = (id: string, checked: boolean) => {
        if (checked) {
            setLocalVisible([...localVisible, id]);
        } else {
            if (localVisible.length <= 1 && localVisible.includes(id)) {
                return;
            }
            setLocalVisible(localVisible.filter((lid) => lid !== id));
        }
    };

    const handleSave = () => {
        onChange(localVisible);
        onClose();
    };

    return (
        <MotionDialog open={open} onOpenChange={(v) => !v && onClose()}>
            <MotionDialogContent className="max-w-[800px] p-0 overflow-hidden bg-surface border-border">
                <MotionDialogHeader className="px-6 py-4 border-b border-border/10">
                    <MotionDialogTitle>Настройка таблицы</MotionDialogTitle>
                </MotionDialogHeader>

                <div className="p-6">
                    <div className="grid grid-cols-3 gap-3">
                        {columns.map((col) => (
                            <SwitchCard
                                key={col.id}
                                label={col.label}
                                checked={localVisible.includes(col.id)}
                                onCheckedChange={(c) => handleToggle(col.id, c)}
                                className="w-full"
                            />
                        ))}
                    </div>
                </div>

                <div className="flex justify-end gap-3 px-6 py-4 border-t border-border/10 bg-muted/5">
                    <Button view="flat" onClick={onClose}>
                        Отмена
                    </Button>
                    <Button view="action" onClick={handleSave}>
                        Сохранить
                    </Button>
                </div>
            </MotionDialogContent>
        </MotionDialog>
    );
}
