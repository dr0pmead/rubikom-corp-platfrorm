"use client";

import { useMemo } from "react";
import { Select } from "@/components/rplus-ui/Select";
import { Checkbox } from "@/components/rplus-ui/Checkbox";
import { MetaList } from "@/lib/meta/api";

interface SelectFieldConfigProps {
    targetListId: string;
    isManualMode: boolean;
    manualValues: string[];
    onTargetListIdChange: (id: string) => void;
    onIsManualModeChange: (isManual: boolean) => void;
    onManualValuesChange: (values: string[]) => void;
    allLists: MetaList[];
}

export function SelectFieldConfig({
    targetListId,
    isManualMode,
    onTargetListIdChange,
    onIsManualModeChange,
    allLists
}: SelectFieldConfigProps) {
    const listOptions = useMemo(() => {
        return allLists.map(l => ({ value: l.id, label: l.title }));
    }, [allLists]);

    return (
        <div className="flex flex-col gap-4 w-full">
            <div className="p-4 bg-muted/40 rounded-lg space-y-4 border border-border/50">
                {!isManualMode && (
                    <Select
                        value={targetListId}
                        onValueChange={onTargetListIdChange}
                        options={listOptions}
                        placeholder="Select list..."
                    />
                )}
                <div className="flex items-center gap-2">
                    <Checkbox
                        checked={isManualMode}
                        onUpdate={onIsManualModeChange}
                        label="Manual values"
                    />
                </div>
            </div>
        </div>
    );
}
