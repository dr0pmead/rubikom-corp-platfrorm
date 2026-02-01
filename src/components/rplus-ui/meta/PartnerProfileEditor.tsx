"use client";

import { useMemo } from "react";
import { Icon } from "@gravity-ui/uikit";
import { LayoutList, CircleQuestion } from "@gravity-ui/icons";
import { Input } from "@/components/rplus-ui/Input";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { MetadataTemplateField } from "./MetadataEditor";

export interface PartnerProfileEditorProps {
    metadata: Record<string, any>;
    templates: MetadataTemplateField[];
    onChange: (meta: Record<string, any>) => void;
    readOnly?: boolean;
}

export function PartnerProfileEditor({
    metadata,
    templates,
    onChange,
    readOnly,
}: PartnerProfileEditorProps) {

    // --- Actions ---
    const updateMetadata = (key: string, value: any) => {
        onChange({ ...(metadata || {}), [key]: value });
    };

    const fields = useMemo(() => {
        return templates.filter(t => !t.isSystem); // Filter out system fields for this view
    }, [templates]);

    if (fields.length === 0) {
        return (
            <EmptyState
                title="Нет полей профиля"
                description="Добавьте поля в настройках метаданных, чтобы они появились здесь."
                icon={LayoutList}
            />
        );
    }

    // --- Renderers ---
    const renderField = (field: MetadataTemplateField) => {
        const value = metadata?.[field.key];
        const options = field.optionsJson ? JSON.parse(field.optionsJson || "{}") : {};
        const type = options.uiPreset || field.dataType || "text";

        // Common props
        const label = field.title || field.key;
        const description = options.description;
        const isDisabled = readOnly;

        // 1. Boolean -> SwitchCard
        if (type === "boolean") {
            return (
                <SwitchCard
                    key={field.key}
                    label={label}
                    checked={Boolean(value)}
                    onCheckedChange={(val) => updateMetadata(field.key, val)}
                    className="w-full"
                />
            );
        }

        // 2. Textarea -> TextArea
        if (type === "textarea" || type === "json") {
            return (
                <TextArea
                    key={field.key}
                    label={label}
                    description={description}
                    value={typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? "")}
                    onUpdate={(val) => {
                        // For JSON, try to parse, else keep as string (MetadataEditor logic)
                        // But for textarea just save string
                        if (type === "json") {
                            try { updateMetadata(field.key, JSON.parse(val)); } catch { /* incomplete json */ }
                        } else {
                            updateMetadata(field.key, val);
                        }
                    }}
                    disabled={isDisabled}
                    minRows={3}
                    className="w-full"
                />
            );
        }

        // 3. Number -> Input type=number
        if (type === "number") {
            return (
                <Input
                    key={field.key}
                    label={label}
                    description={description}
                    type="number"
                    value={String(value ?? "")}
                    onUpdate={(val) => updateMetadata(field.key, Number(val))}
                    disabled={isDisabled}
                    className="w-full"
                />
            );
        }

        // 4. Default -> Input
        return (
            <Input
                key={field.key}
                label={label}
                description={description}
                value={value ? String(value) : ""}
                onUpdate={(val) => updateMetadata(field.key, val)}
                disabled={isDisabled}
                className="w-full"
            />
        );
    };

    return (
        <div className="h-full overflow-y-auto custom-scrollbar p-8">
            <div className="max-w-3xl space-y-6">
                <div className="mb-6">
                    <h3 className="text-lg font-medium text-foreground">Профиль партнёра</h3>
                    <p className="text-sm text-muted-foreground">
                        Заполните значения полей, которые будут передаваться в интеграцию.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6">
                    {fields.map(renderField)}
                </div>
            </div>
        </div>
    );
}
