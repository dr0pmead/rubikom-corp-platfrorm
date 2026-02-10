import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Edit2, Save, X } from "lucide-react";
import { FieldRow } from "@/components/rplus-ui/FieldRow";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { cn } from "@/lib/utils";

export interface JsonFieldConfig {
    key: string;
    label: string;
    type: "text" | "date" | "select" | "number";
    options?: string[]; // For select
    placeholder?: string;
    required?: boolean;
    width?: string; // Optional width class (e.g. w-1/3)
}

interface DynamicJsonListProps {
    title?: string;
    items: Record<string, any>[];
    fields: JsonFieldConfig[];
    onChange: (items: Record<string, any>[]) => void;
    emptyText?: string;
    addItemLabel?: string;
    className?: string;
    readOnly?: boolean;
}

export function DynamicJsonList({
    title,
    items = [],
    fields,
    onChange,
    emptyText = "Нет записей",
    addItemLabel = "Добавить",
    className,
    readOnly = false
}: DynamicJsonListProps) {
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [editForm, setEditForm] = useState<Record<string, any> | null>(null);

    // If -1, we are creating a new item
    const startEditing = (index: number) => {
        if (readOnly) return;
        setEditingIndex(index);
        if (index === -1) {
            setEditForm({});
        } else {
            setEditForm({ ...items[index] });
        }
    };

    const cancelEdit = () => {
        setEditingIndex(null);
        setEditForm(null);
    };

    const saveItem = () => {
        if (!editForm) return;

        // Basic validation
        for (const f of fields) {
            if (f.required && !editForm[f.key]) {
                // Simple alert or toast could go here, for now just block
                return;
            }
        }

        const newItems = [...items];
        if (editingIndex === -1) {
            newItems.push(editForm);
        } else if (editingIndex !== null) {
            newItems[editingIndex] = editForm;
        }

        onChange(newItems);
        cancelEdit();
    };

    const removeItem = (index: number) => {
        if (readOnly) return;
        const newItems = [...items];
        newItems.splice(index, 1);
        onChange(newItems);
    };

    const updateEditField = (key: string, value: any) => {
        setEditForm(prev => prev ? { ...prev, [key]: value } : null);
    };

    const renderFieldInput = (field: JsonFieldConfig) => {
        if (!editForm) return null;

        const val = editForm[field.key];

        if (field.type === "select") {
            const opts = (field.options || []).map(o => ({ value: o, label: o }));
            return (
                <Select
                    value={val}
                    onChange={(v) => updateEditField(field.key, v)}
                    options={opts}
                    placeholder={field.placeholder || field.label}
                />
            );
        }

        if (field.type === "date") {
            return (
                <input
                    type="date"
                    className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm"
                    value={val ?? ""}
                    onChange={(e) => updateEditField(field.key, e.target.value)}
                    placeholder={field.placeholder || field.label}
                />
            );
        }

        return (
            <Input
                type={field.type === "number" ? "number" : "text"}
                value={val}
                onUpdate={(v) => updateEditField(field.key, v)}
                placeholder={field.placeholder || field.label}
            />
        );
    };

    // Helper to format date for display
    const formatValue = (field: JsonFieldConfig, val: any) => {
        if (!val) return "-";
        if (field.type === "date") {
            try {
                return new Date(val).toLocaleDateString();
            } catch {
                return val;
            }
        }
        return val;
    };

    return (
        <div className={cn("space-y-4", className)}>
            {title && <div className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>}

            {/* List */}
            <div className="space-y-2">
                {items.map((item, idx) => {
                    if (editingIndex === idx) {
                        // Edit Mode Row
                        return (
                            <div key={idx} className="p-4 border rounded-lg bg-muted/30 border-primary/20 space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {fields.map(f => (
                                        <div key={f.key} className={f.width}>
                                            <div className="text-xs mb-1 font-medium text-muted-foreground">{f.label} {f.required && "*"}</div>
                                            {renderFieldInput(f)}
                                        </div>
                                    ))}
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <Button size="sm" variant="ghost" onClick={cancelEdit}>Отмена</Button>
                                    <Button size="sm" onClick={saveItem}>Сохранить</Button>
                                </div>
                            </div>
                        );
                    }

                    // View Mode Row
                    return (
                        <div key={idx} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/10 transition-colors group">
                            <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-2">
                                {fields.map(f => (
                                    <div key={f.key} className={cn("text-sm", f.width)}>
                                        <span className="text-muted-foreground text-xs mr-2">{f.label}:</span>
                                        <span className="font-medium">{formatValue(f, item[f.key])}</span>
                                    </div>
                                ))}
                            </div>
                            {!readOnly && (
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEditing(idx)}>
                                        <Edit2 className="h-4 w-4" />
                                    </Button>
                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => removeItem(idx)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            )}
                        </div>
                    );
                })}

                {/* Empty State */}
                {items.length === 0 && editingIndex !== -1 && (
                    <div className="p-6 text-center text-muted-foreground text-sm border border-dashed rounded-lg bg-muted/10">
                        {emptyText}
                    </div>
                )}

                {/* Add New Form */}
                {editingIndex === -1 ? (
                    <div className="p-4 border rounded-lg bg-muted/30 border-primary/20 space-y-4">
                        <div className="font-medium text-sm mb-2">Новая запись</div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {fields.map(f => (
                                <div key={f.key} className={f.width}>
                                    <div className="text-xs mb-1 font-medium text-muted-foreground">{f.label} {f.required && "*"}</div>
                                    {renderFieldInput(f)}
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button size="sm" variant="ghost" onClick={cancelEdit}>Отмена</Button>
                            <Button size="sm" onClick={saveItem}>Добавить</Button>
                        </div>
                    </div>
                ) : (
                    !readOnly && editingIndex === null && (
                        <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => startEditing(-1)}>
                            <Plus className="h-4 w-4 mr-2" />
                            {addItemLabel}
                        </Button>
                    )
                )}
            </div>
        </div>
    );
}
