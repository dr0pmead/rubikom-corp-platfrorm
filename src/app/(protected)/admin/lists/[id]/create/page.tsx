"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageCreate } from "@/components/rplus-ui/crud/PageCreate";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Input } from "@/components/rplus-ui/Input";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { Select } from "@/components/rplus-ui/Select";
import { Button } from "@/components/rplus-ui/Button";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { MultiValueInput } from "@/components/rplus-ui/MultiValueInput";
import {
    createMetaListItem,
    listMetaFields,
    listMetaLists,
    listMetaListItems,
    MetaFieldDefinition,
    MetaList,
} from "@/lib/meta/api";
import { listOrgNodes, type OrgNodeListItem } from "@/lib/organization/api";
import { useAuthStore } from "@/lib/auth/store";
import { isValidTenantId } from "@/lib/auth/tenant";

type SelectOption = { value: string; label: string };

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
        showInCreate: ui.showInCreate !== false,
        readOnlyCreate: ui.readOnlyCreate === true,
    };
}

// Transliteration helper for auto-generating code from Russian name
const cyrillicToLatin: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function transliterate(text: string): string {
    return text
        .toLowerCase()
        .split('')
        .map(char => cyrillicToLatin[char] ?? char)
        .join('')
        .replace(/[^a-z0-9]+/g, '_') // Replace non-alphanumeric with underscore
        .replace(/^_+|_+$/g, '')     // Trim underscores
        .substring(0, 50);            // Limit length
}

export default function CreateListItemPage() {
    const router = useRouter();
    const params = useParams();
    const id = String(params?.id ?? "");

    const [list, setList] = useState<MetaList | null>(null);
    const [fields, setFields] = useState<MetaFieldDefinition[]>([]);
    const [loading, setLoading] = useState(true);

    const [itemCode, setItemCode] = useState("");
    const [itemExternalId, setItemExternalId] = useState("");
    const [itemOrder, setItemOrder] = useState(0);
    const [itemActive, setItemActive] = useState(true);
    // Cascading org binding: organization -> division -> department
    const [bindOrgId, setBindOrgId] = useState("");
    const [bindDivisionId, setBindDivisionId] = useState("");
    const [bindDepartmentId, setBindDepartmentId] = useState("");
    const [itemValues, setItemValues] = useState<Record<string, any>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [selectOptionsByKey, setSelectOptionsByKey] = useState<Record<string, SelectOption[]>>({});
    const [selectLoadingByKey, setSelectLoadingByKey] = useState<Record<string, boolean>>({});
    const [orgNodes, setOrgNodes] = useState<OrgNodeListItem[]>([]);
    const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
    const loaded = useAuthStore((s) => s.loaded);
    const tenantId = useAuthStore((s) => s.tenantId);
    const permissions = useAuthStore((s) => s.permissions);
    const isRoot = permissions.includes("*");
    // isRoot can edit any system list
    const isSystemListReadOnly = list?.isSystem === true && list?.key !== "loyalty_levels" && !isRoot;
    const isPositionsList = list?.key === "positions";

    const reload = async () => {
        setLoading(true);
        const lists = await listMetaLists();
        const target = lists.find((item) => item.id === id) ?? null;
        setList(target);

        if (target?.entityTypeId) {
            const nextFields = await listMetaFields(target.entityTypeId);
            setFields(nextFields);
        }
        setLoading(false);
    };

    useEffect(() => {
        void reload();
    }, [id]);

    // Load org nodes for org node binding (positions list)
    useEffect(() => {
        if (!loaded || !isValidTenantId(tenantId)) return;
        listOrgNodes({ tenantId }).then(setOrgNodes).catch(console.error);
    }, [loaded, tenantId]);

    // Organizations only (type=ORGANIZATION) - Groups are parents of organizations
    const organizationOptions = useMemo(() => {
        return orgNodes
            .filter(n => n.type.toLowerCase() === "organization")
            .map(n => ({ value: n.id, label: n.name }));
    }, [orgNodes]);

    // Divisions filtered by selected organization
    const divisionOptions = useMemo(() => {
        if (!bindOrgId) return [];
        return orgNodes
            .filter(n => n.type.toLowerCase() === "division" && n.parentId === bindOrgId)
            .map(n => ({ value: n.id, label: n.name }));
    }, [orgNodes, bindOrgId]);

    // Departments filtered by selected division
    const departmentOptions = useMemo(() => {
        if (!bindDivisionId) return [];
        return orgNodes
            .filter(n => n.type.toLowerCase() === "department" && n.parentId === bindDivisionId)
            .map(n => ({ value: n.id, label: n.name }));
    }, [orgNodes, bindDivisionId]);

    // Clear child selections when parent changes
    useEffect(() => {
        setBindDivisionId("");
        setBindDepartmentId("");
    }, [bindOrgId]);

    useEffect(() => {
        setBindDepartmentId("");
    }, [bindDivisionId]);

    // Effective org node ID = lowest selected level (department > division > organization)
    const effectiveOrgNodeId = bindDepartmentId || bindDivisionId || bindOrgId || null;

    const metaFieldsForItems = useMemo(() => {
        return fields
            .filter((field) => field.isActive)
            .filter((field) => getUiOptions(field).showInCreate)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }, [fields]);

    const updateItemValue = (key: string, value: any) => {
        setItemValues((prev) => ({ ...prev, [key]: value }));
    };

    useEffect(() => {
        if (fields.length === 0) return;
        setItemValues((prev) => {
            const next = { ...prev };
            fields.forEach((field) => {
                if (next[field.key] !== undefined) return;
                const options = parseFieldOptions(field);
                if (options.defaultValue === undefined) return;
                if (getMultipleFlag(options)) {
                    const valueArray = Array.isArray(options.defaultValue)
                        ? options.defaultValue
                        : options.defaultValue !== null && options.defaultValue !== undefined && options.defaultValue !== ""
                            ? [options.defaultValue]
                            : [];
                    next[field.key] = valueArray;
                    return;
                }
                next[field.key] = options.defaultValue;
            });
            return next;
        });
    }, [fields]);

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

    const handleSave = async () => {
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
            organizationNodeId: effectiveOrgNodeId,
            valueJson: JSON.stringify({ ...itemValues, name, title: name }),
        };

        const result = await createMetaListItem(id, payload);
        setIsSaving(false);

        if (!result.ok) {
            toast.error("Failed to create item.");
            return;
        }

        toast.success("Item created.");
        router.push(`/admin/lists/${id}`);
    };

    const renderFieldInput = (field: MetaFieldDefinition) => {
        const value = itemValues[field.key];
        const required = field.isRequired;
        const label = field.title;
        const options = parseFieldOptions(field);
        const uiPreset = options.uiPreset;
        const isMultiple = getMultipleFlag(options);
        const isReadOnly = getUiOptions(field).readOnlyCreate;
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
                    <input
                        type="date"
                        className="w-full rounded-lg border border-border/60 bg-[var(--rplus-input-bg-base)] px-3 py-2 text-sm text-foreground outline-none focus:border-brand-500 transition-colors disabled:opacity-50"
                        value={value ?? ""}
                        onChange={(e) => updateItemValue(field.key, e.target.value)}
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
                            values={Array.isArray(value) ? value : []}
                            onChange={(v) => updateItemValue(field.key, v)}
                            disabled={isReadOnly}
                            options={selectOptions}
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
                        loading={isSelectLoading}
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
                <PageCreate title="List not found" backUrl="/admin/lists">
                    <EmptyState
                        title="List not found"
                        description="Check the link or return to the lists catalog."
                        action={<Button onClick={() => router.push("/admin/lists")}>Back to lists</Button>}
                    />
                </PageCreate>
            </AccessGate>
        );
    }

    if (!loading && isSystemListReadOnly) {
        return (
            <AccessGate capability={[Permissions.META_LISTS_READ]}>
                <PageCreate title={list?.title ?? "List"} backUrl={`/admin/lists/${id}`}>
                    <EmptyState
                        title="System list"
                        description="System lists are read-only."
                        action={<Button onClick={() => router.push(`/admin/lists/${id}`)}>Back</Button>}
                    />
                </PageCreate>
            </AccessGate>
        );
    }

    return (
        <AccessGate capability={[Permissions.META_LISTS_MANAGE]}>
            <PageCreate
                title={`New item: ${list?.title ?? "..."}`}
                backUrl={`/admin/lists/${id}`}
                breadcrumbs={[
                    { text: "Lists", action: () => router.push("/admin/lists") },
                    { text: list?.title ?? "...", action: () => router.push(`/admin/lists/${id}`) },
                    { text: "New item", current: true },
                ]}
                onSave={handleSave}
                isSaving={isSaving}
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
                        <FormRow label="Название" required>
                            <Input
                                value={itemValues.name ?? ""}
                                onUpdate={(v) => {
                                    updateItemValue("name", v);
                                    // Auto-generate code from name if not manually edited
                                    if (!codeManuallyEdited) {
                                        setItemCode(transliterate(v));
                                    }
                                }}
                                placeholder="Название элемента"
                            />
                        </FormRow>

                        <FormRow label="Код" required description="Автоматически генерируется из названия">
                            <Input
                                value={itemCode}
                                onUpdate={(v) => {
                                    setItemCode(v);
                                    setCodeManuallyEdited(true);
                                }}
                                placeholder="code"
                            />
                        </FormRow>

                        {metaFieldsForItems.filter(f => f.key !== "name").map(renderFieldInput)}

                        {isPositionsList && (
                            <>
                                <FormRow label="Организация" description="Привязка должности к организации (опционально)">
                                    <Select
                                        value={bindOrgId}
                                        onChange={(v) => setBindOrgId(v)}
                                        options={organizationOptions}
                                        placeholder="— Без привязки —"
                                    />
                                </FormRow>

                                {bindOrgId && divisionOptions.length > 0 && (
                                    <FormRow label="Подразделение" description="Уточнение до подразделения (опционально)">
                                        <Select
                                            value={bindDivisionId}
                                            onChange={(v) => setBindDivisionId(v)}
                                            options={divisionOptions}
                                            placeholder="— Все подразделения —"
                                        />
                                    </FormRow>
                                )}

                                {bindDivisionId && departmentOptions.length > 0 && (
                                    <FormRow label="Отдел" description="Уточнение до отдела (опционально)">
                                        <Select
                                            value={bindDepartmentId}
                                            onChange={(v) => setBindDepartmentId(v)}
                                            options={departmentOptions}
                                            placeholder="— Все отделы —"
                                        />
                                    </FormRow>
                                )}
                            </>
                        )}
                    </section>

                    {/* Служебные данные */}
                    <section className="space-y-5 pt-6 border-t border-border/40">
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Служебные данные
                        </h3>

                        <FormRow label="Порядок сортировки">
                            <Input type="number" value={String(itemOrder)} onUpdate={(v) => setItemOrder(Number(v) || 0)} />
                        </FormRow>

                        <FormRow label="Активен">
                            <SwitchCard label="Активен" checked={itemActive} onUpdate={setItemActive} />
                        </FormRow>
                    </section>
                </div>
            </PageCreate>
        </AccessGate>
    );
}
