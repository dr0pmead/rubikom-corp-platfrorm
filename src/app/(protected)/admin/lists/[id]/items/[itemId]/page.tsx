"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageEdit } from "@/components/rplus-ui/crud/PageEdit";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Input } from "@/components/rplus-ui/Input";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { Select } from "@/components/rplus-ui/Select";
import { Button } from "@/components/rplus-ui/Button";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { MultiValueInput } from "@/components/rplus-ui/MultiValueInput";
import {
    updateMetaListItem,
    deleteMetaListItem,
    listMetaFields,
    listMetaLists,
    listMetaListItems,
    MetaFieldDefinition,
    MetaList,
    MetaListItem
} from "@/lib/meta/api";
import { useAuthStore } from "@/lib/auth/store";

type SelectOption = { value: string; label: string };

function parseValueJson(json?: string | null) {
    if (!json) return {};
    try {
        return JSON.parse(json) as Record<string, any>;
    } catch {
        return {};
    }
}

function parseFieldOptions(field: MetaFieldDefinition): Record<string, any> {
    if (!field.optionsJson) return {};
    try {
        return JSON.parse(field.optionsJson) as Record<string, any>;
    } catch {
        return {};
    }
}

function parseReferenceSource(field: MetaFieldDefinition): { listId?: string } | null {
    if (!field.referenceSourceJson) return null;
    try {
        return JSON.parse(field.referenceSourceJson) as { listId?: string };
    } catch {
        return null;
    }
}

function getMultipleFlag(options: Record<string, any>): boolean {
    if (options?.behavior && typeof options.behavior.multiple === "boolean") {
        return options.behavior.multiple === true;
    }
    return options.multiple === true;
}

function getUiOptions(field: MetaFieldDefinition) {
    const options = parseFieldOptions(field);
    const ui = options.ui ?? {};
    return {
        showInEdit: ui.showInEdit !== false,
        readOnlyEdit: ui.readOnlyEdit === true,
    };
}

export default function EditListItemPage() {
    const router = useRouter();
    const params = useParams();
    const listId = String(params?.id ?? "");
    const itemId = String(params?.itemId ?? "");

    const [list, setList] = useState<MetaList | null>(null);
    const [fields, setFields] = useState<MetaFieldDefinition[]>([]);
    const [item, setItem] = useState<MetaListItem | null>(null);
    const [loading, setLoading] = useState(true);

    const [itemCode, setItemCode] = useState("");
    const [itemExternalId, setItemExternalId] = useState("");
    const [itemOrder, setItemOrder] = useState(0);
    const [itemActive, setItemActive] = useState(true);
    const [itemValues, setItemValues] = useState<Record<string, any>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [selectOptionsByKey, setSelectOptionsByKey] = useState<Record<string, SelectOption[]>>({});
    const [selectLoadingByKey, setSelectLoadingByKey] = useState<Record<string, boolean>>({});

    const permissions = useAuthStore((s) => s.permissions);
    const isRoot = permissions.includes("*");
    // isRoot can edit any system list
    const isSystemListReadOnly = list?.isSystem === true && list?.key !== "loyalty_levels" && !isRoot;

    const reload = async () => {
        setLoading(true);
        const lists = await listMetaLists();
        const targetList = lists.find((l) => l.id === listId) ?? null;
        setList(targetList);

        if (targetList?.entityTypeId) {
            const nextFields = await listMetaFields(targetList.entityTypeId);
            setFields(nextFields);
        }

        const items = await listMetaListItems(listId);
        const targetItem = items.find((i) => i.id === itemId) ?? null;

        if (targetItem) {
            setItem(targetItem);
            setItemCode(targetItem.code);
            setItemExternalId(targetItem.externalId ?? "");
            setItemOrder(targetItem.order ?? 0);
            setItemActive(targetItem.isActive);

            const values = parseValueJson(targetItem.valueJson);
            if (!values.name) values.name = targetItem.title;
            setItemValues(values);
        }

        setLoading(false);
    };

    useEffect(() => {
        void reload();
    }, [listId, itemId]);

    useEffect(() => {
        if (fields.length === 0) return;
        const load = async () => {
            const nextOptions: Record<string, SelectOption[]> = {};
            for (const field of fields) {
                if (field.dataType !== "select") continue;
                const options = parseFieldOptions(field);
                if (Array.isArray(options.values)) {
                    nextOptions[field.key] = options.values.map((value: string) => ({ value, label: value }));
                    continue;
                }
                const ref = parseReferenceSource(field);
                if (ref?.listId) {
                    setSelectLoadingByKey((prev) => ({ ...prev, [field.key]: true }));
                    try {
                        const items = await listMetaListItems(ref.listId);
                        nextOptions[field.key] = items
                            .filter((item) => item.isActive)
                            .map((item) => ({ value: item.code, label: item.title }));
                    } finally {
                        setSelectLoadingByKey((prev) => ({ ...prev, [field.key]: false }));
                    }
                }
            }
            setSelectOptionsByKey(nextOptions);
        };
        void load();
    }, [fields]);

    const metaFieldsForItems = useMemo(() => {
        return fields
            .filter((field) => field.isActive)
            .filter((field) => getUiOptions(field).showInEdit)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }, [fields]);

    const updateItemValue = (key: string, value: any) => {
        setItemValues((prev) => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        if (!item) return;

        if (!itemCode.trim()) {
            toast.error("Fill in the item code.");
            return;
        }
        const name = String(itemValues.name ?? "").trim();
        if (!name) {
            toast.error("Fill in the item name.");
            return;
        }

        const missingRequired = metaFieldsForItems.find((field) => {
            if (!field.isRequired) return false;
            const value = itemValues[field.key];
            if (Array.isArray(value)) {
                return value.length === 0;
            }
            return value === null || value === undefined || value === "";
        });

        if (missingRequired) {
            toast.error(`Fill the required field: ${missingRequired.title}`);
            return;
        }

        setIsSaving(true);
        const payload = {
            code: itemCode.trim(),
            title: name,
            externalId: itemExternalId.trim() || null,
            order: Number(itemOrder) || 0,
            isActive: itemActive,
            valueJson: JSON.stringify({ ...itemValues, name, title: name }),
        };

        const result = await updateMetaListItem(listId, itemId, payload);
        setIsSaving(false);

        if (!result.ok) {
            toast.error("Failed to update item.");
            return;
        }

        toast.success("Item updated.");
        router.push(`/admin/lists/${listId}`);
    };

    const handleDelete = async () => {
        if (!item) return;
        if (!confirm("Delete this item?")) return;
        setIsDeleting(true);
        const res = await deleteMetaListItem(listId, itemId);
        if (res.ok) {
            toast.success("Item deleted.");
            router.push(`/admin/lists/${listId}`);
        } else {
            toast.error("Delete failed.");
            setIsDeleting(false);
        }
    };

    const renderFieldInput = (field: MetaFieldDefinition) => {
        const value = itemValues[field.key];
        const required = field.isRequired;
        const label = field.title;
        const options = parseFieldOptions(field);
        const isMultiple = getMultipleFlag(options);
        const isReadOnly = getUiOptions(field).readOnlyEdit;
        const selectOptions = selectOptionsByKey[field.key] ?? [];
        const isSelectLoading = selectLoadingByKey[field.key] === true;

        if (field.dataType === "text" || field.dataType === "string") {
            return (
                <FormRow key={field.key} label={label} required={required}>
                    <Input
                        value={value ?? ""}
                        onUpdate={(v) => updateItemValue(field.key, v)}
                        disabled={isReadOnly}
                        placeholder={options.placeholder}
                    />
                </FormRow>
            );
        }

        if (field.dataType === "textarea") {
            return (
                <FormRow key={field.key} label={label} required={required}>
                    <TextArea
                        value={value ?? ""}
                        onUpdate={(v) => updateItemValue(field.key, v)}
                        disabled={isReadOnly}
                        placeholder={options.placeholder}
                    />
                </FormRow>
            );
        }

        if (field.dataType === "number") {
            return (
                <FormRow key={field.key} label={label} required={required}>
                    <Input
                        type="number"
                        value={value ?? ""}
                        onUpdate={(v) => updateItemValue(field.key, v === "" ? "" : Number(v))}
                        disabled={isReadOnly}
                        placeholder={options.placeholder}
                    />
                </FormRow>
            );
        }

        if (field.dataType === "date" || field.dataType === "datetime") {
            return (
                <FormRow key={field.key} label={label} required={required}>
                    <Input
                        type="date"
                        value={value ?? ""}
                        onUpdate={(v) => updateItemValue(field.key, v)}
                        disabled={isReadOnly}
                    />
                </FormRow>
            );
        }

        if (field.dataType === "select") {
            if (isMultiple) {
                return (
                    <FormRow key={field.key} label={label} required={required}>
                        <MultiValueInput
                            value={Array.isArray(value) ? value : []}
                            onUpdate={(v) => updateItemValue(field.key, v)}
                            disabled={isReadOnly}
                            options={selectOptions}
                            isLoading={isSelectLoading}
                            placeholder={options.placeholder}
                        />
                    </FormRow>
                );
            }

            return (
                <FormRow key={field.key} label={label} required={required}>
                    <Select
                        value={value ?? ""}
                        onValueChange={(v) => updateItemValue(field.key, v)}
                        options={selectOptions}
                        isLoading={isSelectLoading}
                        disabled={isReadOnly}
                        placeholder={options.placeholder}
                    />
                </FormRow>
            );
        }

        if (field.dataType === "checkbox" || field.dataType === "bool" || field.dataType === "boolean") {
            return (
                <FormRow key={field.key} label={label} required={required}>
                    <SwitchCard
                        label={label}
                        checked={Boolean(value)}
                        onUpdate={(v) => updateItemValue(field.key, v)}
                        disabled={isReadOnly}
                    />
                </FormRow>
            );
        }

        return (
            <FormRow key={field.key} label={label} required={required}>
                <Input
                    value={value ?? ""}
                    onUpdate={(v) => updateItemValue(field.key, v)}
                    disabled={isReadOnly}
                    placeholder={options.placeholder}
                />
            </FormRow>
        );
    };

    if (!loading && !list) {
        return (
            <AccessGate capability={[Permissions.META_LISTS_READ]}>
                <PageEdit title="List not found" backUrl="/admin/lists">
                    <EmptyState
                        title="List not found"
                        description="Check the link or return to the lists catalog."
                        action={<Button onClick={() => router.push("/admin/lists")}>Back to lists</Button>}
                    />
                </PageEdit>
            </AccessGate>
        );
    }

    if (!loading && isSystemListReadOnly) {
        return (
            <AccessGate capability={[Permissions.META_LISTS_READ]}>
                <PageEdit title={list?.title ?? "List"} backUrl={`/admin/lists/${listId}`}>
                    <EmptyState
                        title="System list"
                        description="System lists are read-only."
                        action={<Button onClick={() => router.push(`/admin/lists/${listId}`)}>Back</Button>}
                    />
                </PageEdit>
            </AccessGate>
        );
    }

    return (
        <AccessGate capability={[Permissions.META_LISTS_MANAGE]}>
            <PageEdit
                title={`Edit item: ${list?.title ?? "..."}`}
                backUrl={`/admin/lists/${listId}`}
                breadcrumbs={[
                    { text: "Lists", action: () => router.push("/admin/lists") },
                    { text: list?.title ?? "...", action: () => router.push(`/admin/lists/${listId}`) },
                    { text: item?.title ?? "Edit item", current: true },
                ]}
                onSave={handleSave}
                isSaving={isSaving}
                onDelete={handleDelete}
                isDeleting={isDeleting}
                isLoading={loading}
            >
                <div className="flex items-center gap-1 border-b border-border/40 px-6 bg-card sticky top-0 z-10">
                    <button
                        className="px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px] border-brand-500 text-foreground"
                    >
                        Основная информация
                    </button>
                </div>

                <div className="p-6 space-y-8 max-w-2xl">
                    {/* Основные данные */}
                    <section className="space-y-5">
                        <FormRow label="Код" required>
                            <Input value={itemCode} onUpdate={setItemCode} placeholder="code" disabled />
                        </FormRow>

                        {metaFieldsForItems.map(renderFieldInput)}
                    </section>

                    {/* Служебные данные */}
                    <section className="space-y-5 pt-6 border-t border-border/40">
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Служебные данные
                        </h3>

                        <FormRow label="Порядок сортировки">
                            <Input type="number" value={itemOrder} onUpdate={(v) => setItemOrder(Number(v) || 0)} />
                        </FormRow>

                        <FormRow label="Активен">
                            <SwitchCard label="Активен" checked={itemActive} onUpdate={setItemActive} />
                        </FormRow>
                    </section>
                </div>
            </PageEdit>
        </AccessGate>
    );
}
