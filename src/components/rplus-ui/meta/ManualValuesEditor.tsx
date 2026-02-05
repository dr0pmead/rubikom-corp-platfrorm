"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Icon } from "@gravity-ui/uikit";
import { Plus, Xmark, Grip, ArrowDownToSquare } from "@gravity-ui/icons";
import { Reorder } from "framer-motion";

interface ManualValuesEditorProps {
    values: string[];
    onChange: (values: string[]) => void;
    disabled?: boolean;
}

export function ManualValuesEditor({ values, onChange, disabled = false }: ManualValuesEditorProps) {
    const [items, setItems] = useState<{ id: string; text: string }[]>([]);

    useEffect(() => {
        if (items.length === 0 && values.length > 0) {
            setItems(values.map((v) => ({ id: crypto.randomUUID(), text: v })));
        } else if (values.length === 0 && items.length > 0) {
            setItems([]);
        }
    }, [values.length]);

    const handleChange = (id: string, newText: string) => {
        if (disabled) return;
        const nextItems = items.map(item => item.id === id ? { ...item, text: newText } : item);
        setItems(nextItems);
        onChange(nextItems.map(i => i.text));
    };

    const handleAdd = () => {
        if (disabled) return;
        const newItem = { id: crypto.randomUUID(), text: "" };
        const nextItems = [...items, newItem];
        setItems(nextItems);
        onChange(nextItems.map(i => i.text));
    };

    const handleRemove = (id: string) => {
        if (disabled) return;
        const nextItems = items.filter(item => item.id !== id);
        setItems(nextItems);
        onChange(nextItems.map(i => i.text));
    };

    const handleReorder = (newOrder: { id: string; text: string }[]) => {
        if (disabled) return;
        setItems(newOrder);
        onChange(newOrder.map(i => i.text));
    };

    return (
        <div className="space-y-6 w-full">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">List values</h3>
                <div className="flex items-center gap-4 text-sm">
                    <button
                        className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                        disabled={disabled}
                    >
                        <Icon data={ArrowDownToSquare} size={14} />
                        Import
                    </button>
                </div>
            </div>

            <Reorder.Group axis="y" values={items} onReorder={handleReorder} className="space-y-3">
                {items.map((item) => (
                    <Reorder.Item
                        key={item.id}
                        value={item}
                        className="group flex items-center gap-3 p-1.5 pr-3 bg-card border border-border/40 rounded-xl shadow-sm hover:border-border/80 transition-colors"
                    >
                        <div className="text-border group-hover:text-muted-foreground cursor-grab active:cursor-grabbing p-2 rounded transition-colors">
                            <Icon data={Grip} size={16} />
                        </div>

                        <div className="flex-1">
                            <Input
                                value={item.text}
                                onUpdate={(val) => handleChange(item.id, String(val))}
                                placeholder="Value..."
                                className="bg-transparent border-none shadow-none focus-within:ring-0 focus:bg-transparent hover:bg-transparent px-0 h-auto"
                                disabled={disabled}
                            />
                        </div>

                        <button
                            onClick={() => handleRemove(item.id)}
                            className="text-muted-foreground/40 hover:text-destructive p-2 rounded-lg hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100"
                            title="Delete"
                            disabled={disabled}
                        >
                            <Icon data={Xmark} size={16} />
                        </button>
                    </Reorder.Item>
                ))}
            </Reorder.Group>

            {items.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-border/40 rounded-xl bg-muted/20">
                    <p className="text-muted-foreground text-sm mb-4">The list is empty</p>
                    <Button view="action" onClick={handleAdd} disabled={disabled}>
                        <Icon data={Plus} />
                        Add first value
                    </Button>
                </div>
            )}

            {items.length > 0 && (
                <button
                    onClick={handleAdd}
                    className="flex items-center gap-2 text-primary font-medium text-sm px-4 py-2 hover:bg-primary/5 rounded-lg transition-colors"
                    disabled={disabled}
                >
                    <Icon data={Plus} size={16} />
                    Add value
                </button>
            )}
        </div>
    );
}