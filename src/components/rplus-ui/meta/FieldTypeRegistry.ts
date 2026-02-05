import { SelectFieldConfig } from "./configs/SelectFieldConfig";

export type FieldTypeKey = "text" | "number" | "boolean" | "datetime" | "select" | "reference" | "file" | "json";

export interface FieldTypeDefinition {
    key: FieldTypeKey;
    label: string;
    ConfigComponent?: React.ComponentType<any>;
}

export const FIELD_REGISTRY: FieldTypeDefinition[] = [
    { key: "text", label: "Text" },
    { key: "number", label: "Number" },
    { key: "boolean", label: "Yes/No" },
    { key: "datetime", label: "Date/Time" },
    {
        key: "select",
        label: "Select",
        ConfigComponent: SelectFieldConfig
    },
    { key: "reference", label: "Reference" },
    { key: "file", label: "File" },
    { key: "json", label: "JSON" },
];

export const getFieldTypeLabel = (key: string): string => {
    return FIELD_REGISTRY.find(f => f.key === key)?.label || key;
};

export const getFieldConfigComponent = (key: string) => {
    return FIELD_REGISTRY.find(f => f.key === key)?.ConfigComponent || null;
};
