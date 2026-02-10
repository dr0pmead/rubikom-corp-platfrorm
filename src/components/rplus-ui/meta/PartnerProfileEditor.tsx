import { useEffect, useState, useMemo } from "react";
import { Icon } from "@gravity-ui/uikit";
import { LayoutList, CircleQuestion } from "@gravity-ui/icons";
import { Input } from "@/components/rplus-ui/Input";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { FileField } from "@/components/rplus-ui/FileField";

import { Select } from "@/components/rplus-ui/Select";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { MetadataTemplateField } from "./MetadataEditor";
import { listMetaListItems, MetaListItem } from "@/lib/meta/api";
import { uploadIntegrationFile } from "@/lib/integration/api";

export interface PartnerProfileEditorProps {
    metadata: Record<string, any>;
    templates: MetadataTemplateField[];
    onChange: (meta: Record<string, any>) => void;
    readOnly?: boolean;
}

function DynamicSelectField({
    field,
    value,
    onUpdate,
    disabled
}: {
    field: MetadataTemplateField;
    value: any;
    onUpdate: (val: any) => void;
    disabled?: boolean;
}) {
    const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const load = async () => {
            // 1. Manual Values
            try {
                if (field.optionsJson) {
                    const opts = JSON.parse(field.optionsJson);
                    if (opts.values && Array.isArray(opts.values)) {
                        setOptions(opts.values.map((v: string) => ({ value: v, label: v })));
                        return;
                    }
                }
            } catch { }

            // 2. List Reference (from optionsJson or dataSource)
            try {
                const opts = field.optionsJson ? JSON.parse(field.optionsJson) : {};
                const refSource = opts.referenceSource || opts.dataSource;
                if (refSource) {
                    const ref = typeof refSource === 'string' ? JSON.parse(refSource) : refSource;
                    if (ref.listId) {
                        setLoading(true);
                        try {
                            const items = await listMetaListItems(ref.listId);
                            setOptions(items.filter(i => i.isActive).map(i => ({
                                value: i.code,
                                label: i.title
                            })));
                        } catch (e) {
                            console.error("Failed to load list items", e);
                        } finally {
                            setLoading(false);
                        }
                    }
                }
            } catch { }
        };

        void load();
    }, [field]);

    return (
        <Select
            value={value ? String(value) : undefined}
            onValueChange={onUpdate}
            options={options}
            disabled={disabled || loading}
            placeholder={loading ? "Загрузка списка..." : "Выберите значение"}
        />
    );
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
        return templates.filter(t => {
            // REMOVED: System field filter to allow editing of title/description/etc. in profile
            // if (t.isSystem) return false;
            try {
                const opts = t.optionsJson ? JSON.parse(t.optionsJson) : {};
                if (opts.showInProfile === false) return false;
            } catch { /* ignore */ }
            return true;
        });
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

        const commonFormRowPropsWithoutKey = {
            label: label,
            description: description,
            required: options.required,
        };

        const fieldKey = field.key;

        // 0. File -> FileField
        if (type === "file" || field.dataType === "file") {
            const isMultiple = options.multiple === true;
            const maxFiles = options.maxFiles || 10;

            return (
                <FormRow
                    key={fieldKey}
                    {...commonFormRowPropsWithoutKey}
                    description={field.key === "logo" ? undefined : description}
                >
                    <FileField
                        value={value}
                        onUpdate={(val) => {
                            // FileField returns File or File[] or string or string[]
                            updateMetadata(field.key, val);
                        }}
                        disabled={isDisabled}
                        placeholder={field.title || "Выберите файл"}
                        multiple={isMultiple}
                        maxFiles={maxFiles}
                        description={field.key === "logo" ? undefined : description}
                        accept={options.accept}
                    />
                </FormRow>
            );
        }

        // 1. Boolean -> SwitchCard
        if (type === "boolean" || field.dataType === 'boolean') {
            return (
                <FormRow key={fieldKey} {...commonFormRowPropsWithoutKey}>
                    <SwitchCard
                        // Use description inside SwitchCard if provided, or empty? 
                        // FormRow handles the main description. SwitchCard usually is "Title + Desc".
                        // To avoid duplication, we might pass a generic label like "Включено" or use the field title again if appropriate.
                        // For consistency with Create Page, we'll repeat label or use 'Включено'. 
                        // Let's use 'Включено' as it makes more sense for a toggle in a column.
                        label="Включено"
                        checked={Boolean(value)}
                        onCheckedChange={(val) => updateMetadata(field.key, val)}
                        className="w-full"
                    />
                </FormRow>
            );
        }

        // 2. Select -> DynamicSelect
        if (type === "select" || field.dataType === "select") {
            return (
                <FormRow key={fieldKey} {...commonFormRowPropsWithoutKey}>
                    <DynamicSelectField
                        field={field}
                        value={value}
                        onUpdate={(val) => updateMetadata(field.key, val)}
                        disabled={isDisabled}
                    />
                </FormRow>
            );
        }

        // 3. Textarea -> TextArea
        if (type === "textarea" || type === "json") {
            return (
                <FormRow key={fieldKey} {...commonFormRowPropsWithoutKey} align="top">
                    <TextArea
                        value={typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? "")}
                        onUpdate={(val) => {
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
                </FormRow>
            );
        }

        // 4. Number -> Input type=number
        if (type === "number" || field.dataType === "number") {
            return (
                <FormRow key={fieldKey} {...commonFormRowPropsWithoutKey}>
                    <Input
                        type="number"
                        value={String(value ?? "")}
                        onUpdate={(val) => updateMetadata(field.key, Number(val))}
                        disabled={isDisabled}
                        className="w-full"
                    />
                </FormRow>
            );
        }

        // 5. Default -> Input
        return (
            <FormRow key={fieldKey} {...commonFormRowPropsWithoutKey}>
                <Input
                    value={value ? String(value) : ""}
                    onUpdate={(val) => updateMetadata(field.key, val)}
                    disabled={isDisabled}
                    className="w-full"
                />
            </FormRow>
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
