"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageCreate } from "@/components/rplus-ui/crud/PageCreate";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { Checkbox } from "@/components/rplus-ui/Checkbox";
import { ManualValuesEditor } from "@/components/rplus-ui/meta/ManualValuesEditor";
import { FIELD_REGISTRY, getFieldConfigComponent } from "@/components/rplus-ui/meta/FieldTypeRegistry";
import { createHrCustomField } from "@/lib/hr/api";
import { parseHrFieldOptions, serializeHrFieldOptions } from "@/lib/hr/fieldOptions";
import { getMetaListByKey, listMetaListItems, listMetaLists } from "@/lib/meta/api";
import type { HrCustomFieldDefinitionInput, HrCustomFieldType } from "@/lib/hr/api/types";
import type { MetaList } from "@/lib/meta/api";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };

const FIELD_TYPES: { value: HrCustomFieldType; label: string }[] = [
    { value: "text", label: "Text" },
    { value: "number", label: "Number" },
    { value: "date", label: "Date" },
    { value: "select", label: "Select" },
    { value: "checkbox", label: "Checkbox" },
    { value: "textarea", label: "Long text" },
    { value: "file", label: "File" },
];

function formatGroup(tab: string) {
    const safeTab = tab.trim() || "Account";
    return safeTab;
}

function slugifyKey(value: string) {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .replace(/_+/g, "_");
}

export default function CreateUserFieldPage() {
    const router = useRouter();
    const [isSaving, setIsSaving] = useState(false);
    const [allLists, setAllLists] = useState<MetaList[]>([]);

    const [activeTab, setActiveTab] = useState<"settings" | "values">("settings");

    const [key, setKey] = useState("");
    const [label, setLabel] = useState("");
    const [type, setType] = useState<HrCustomFieldType>("text");
    const [tabName, setTabName] = useState("");
    const [tabOptions, setTabOptions] = useState<Option[]>([]);
    const [required, setRequired] = useState(false);
    const [isMultiple, setIsMultiple] = useState(false);
    const [order, setOrder] = useState(0);
    const [placeholder, setPlaceholder] = useState("");
    const [defaultValue, setDefaultValue] = useState("");

    const [showInCreate, setShowInCreate] = useState(true);
    const [showInEdit, setShowInEdit] = useState(true);
    const [readOnlyCreate, setReadOnlyCreate] = useState(false);
    const [readOnlyEdit, setReadOnlyEdit] = useState(false);
    const [showInLink, setShowInLink] = useState(false);

    const [targetListId, setTargetListId] = useState("");
    const [isManualMode, setIsManualMode] = useState(false);
    const [manualValues, setManualValues] = useState<string[]>([]);

    const typeOptions = useMemo(() => {
        const allowed = new Set(FIELD_TYPES.map(t => t.value));
        return FIELD_REGISTRY
            .filter((t) => allowed.has(t.key as HrCustomFieldType))
            .map((t) => ({ value: t.key, label: t.label }));
    }, []);

    useEffect(() => {
        const loadTabs = async () => {
            const tabList = await getMetaListByKey("profile_tabs");
            if (!tabList) {
                toast.error("Profile tabs list is missing in Meta.");
                return;
            }
            const tabs = await listMetaListItems(tabList.id);

            const toOptions = (items: { code: string; title: string; isActive: boolean; order: number }[]) =>
                items
                    .filter((item) => item.isActive)
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                    .map((item) => ({ value: item.code, label: item.title || item.code }));

            const tabOpts = toOptions(tabs);
            setTabOptions(tabOpts);
            if (!tabName && tabOpts.length > 0) setTabName(tabOpts[0].value);
        };

        const loadLists = async () => {
            const lists = await listMetaLists();
            setAllLists(lists);
        };

        loadTabs().catch((err) => {
            console.error(err);
            toast.error("Failed to load tabs from Meta.");
        });
        loadLists().catch((err) => {
            console.error(err);
        });
    }, [tabName]);

    useEffect(() => {
        if (type !== "select" || !isManualMode) {
            if (activeTab === "values") setActiveTab("settings");
        }
    }, [type, isManualMode, activeTab]);

    const handleLabelChange = (val: string) => {
        setLabel(val);
        if (!val) {
            setKey("");
        } else {
            setKey(slugifyKey(val));
        }
    };

    const handleSave = async () => {
        if (tabOptions.length === 0) {
            toast.error("No tabs configured in backend.");
            return;
        }
        if (!key || !label) {
            toast.error("Key and label are required.");
            return;
        }

        const options = parseHrFieldOptions(null);
        options.showInCreate = showInCreate;
        options.showInEdit = showInEdit;
        options.readOnlyCreate = readOnlyCreate;
        options.readOnlyEdit = readOnlyEdit;
        options.inLink = showInLink;
        options.multiple = isMultiple;
        if (placeholder.trim()) options.placeholder = placeholder.trim();
        if (defaultValue.trim()) {
            options._raw = { ...(options._raw ?? {}), defaultValue: defaultValue.trim() };
        }

        const safeTab = formatGroup(tabName);
        if (safeTab === "Documents") {
            options.systemBinding = { target: "hr.profile", path: `documentsData.${key}` };
        } else if (safeTab === "Family") {
            options.systemBinding = { target: "hr.profile", path: `familyData.${key}` };
        }

        if (type === "select") {
            if (isManualMode) {
                options.options = manualValues.filter(Boolean);
            } else {
                const list = allLists.find((l) => l.id === targetListId);
                if (!list) {
                    toast.error("Select a list or enable manual values.");
                    return;
                }
                options.dataSource = { type: "meta.list", listKey: list.key };
            }
        }

        const payload: HrCustomFieldDefinitionInput = {
            key: key.trim(),
            label: label.trim(),
            type,
            group: formatGroup(tabName),
            required,
            order: Number(order) || 0,
            isActive: true,
            placeholder: placeholder.trim() || undefined,
            optionsJson: serializeHrFieldOptions(options),
        };

        setIsSaving(true);
        try {
            const res = await createHrCustomField(payload);
            if (res.ok) {
                toast.success("Field created.");
                router.push("/users/fields");
            } else {
                toast.error(res.error || "Failed to create field.");
            }
        } catch (e: any) {
            toast.error(e.message || "Unexpected error.");
        } finally {
            setIsSaving(false);
        }
    };

    const ConfigComponent = getFieldConfigComponent(type);

    return (
        <AccessGate capability={[Permissions.USERS_MANAGE]}>
            <PageCreate
                title="New field"
                backUrl="/users/fields"
                breadcrumbs={[
                    { text: "Users", action: () => router.push("/users") },
                    { text: "Fields", action: () => router.push("/users/fields") },
                    { text: "New field", current: true },
                ]}
                onSave={handleSave}
                isSaving={isSaving}
                isLoading={false}
            >
                <div className="flex items-center gap-1 border-b border-border/40 px-6 bg-card sticky top-0 z-10">
                    <button
                        onClick={() => setActiveTab("settings")}
                        className={cn(
                            "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                            activeTab === "settings"
                                ? "border-brand-500 text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground/80"
                        )}
                    >
                        Settings
                    </button>
                    {(type === "select" && isManualMode) && (
                        <button
                            onClick={() => setActiveTab("values")}
                            className={cn(
                                "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px]",
                                activeTab === "values"
                                    ? "border-brand-500 text-foreground"
                                    : "border-transparent text-muted-foreground hover:text-foreground/80"
                            )}
                        >
                            Values
                        </button>
                    )}
                </div>

                {activeTab === "settings" && (
                    <div className="p-6 max-w-3xl space-y-6">
                        <FormRow label="Title" required>
                            <Input value={label} onUpdate={handleLabelChange} placeholder="Example: Status" />
                        </FormRow>

                        <FormRow label="Key (ID)" required description="Auto-generated from title (lowercase with underscores)">
                            <Input value={key} onUpdate={setKey} placeholder="status_id" className="font-mono" />
                        </FormRow>

                        <FormRow label="Required">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={required} onUpdate={setRequired} />
                            </div>
                        </FormRow>

                        <FormRow label="Multiple value">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={isMultiple} onUpdate={setIsMultiple} />
                            </div>
                        </FormRow>

                        <FormRow label="Field type" required>
                            <div className="flex flex-col gap-3 w-full">
                                <Select value={type} onValueChange={(v) => setType(v as HrCustomFieldType)} options={typeOptions} />
                                {ConfigComponent && (
                                    <ConfigComponent
                                        targetListId={targetListId}
                                        isManualMode={isManualMode}
                                        manualValues={manualValues}
                                        onTargetListIdChange={setTargetListId}
                                        onIsManualModeChange={setIsManualMode}
                                        onManualValuesChange={setManualValues}
                                        allLists={allLists}
                                    />
                                )}
                            </div>
                        </FormRow>

                        <FormRow label="Tab" required>
                            <Select value={tabName} onValueChange={setTabName} options={tabOptions} />
                        </FormRow>

                        <FormRow label="Sort order">
                            <Input type="number" value={String(order)} onUpdate={(v) => setOrder(Number(v))} />
                        </FormRow>

                        <FormRow label="Default value">
                            <Input value={defaultValue} onUpdate={setDefaultValue} />
                        </FormRow>

                        <FormRow label="Placeholder">
                            <Input value={placeholder} onUpdate={setPlaceholder} placeholder="Shown in the input field" />
                        </FormRow>

                        <div className="h-px bg-border/50 my-4" />

                        <FormRow label="Show in add form">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={showInCreate} onUpdate={setShowInCreate} />
                            </div>
                        </FormRow>

                        <FormRow label="Show in edit form">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={showInEdit} onUpdate={setShowInEdit} />
                            </div>
                        </FormRow>

                        <FormRow label="Read-only (add)">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={readOnlyCreate} onUpdate={setReadOnlyCreate} />
                            </div>
                        </FormRow>

                        <FormRow label="Read-only (edit)">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={readOnlyEdit} onUpdate={setReadOnlyEdit} />
                            </div>
                        </FormRow>

                        <FormRow label="In item link">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={showInLink} onUpdate={setShowInLink} />
                            </div>
                        </FormRow>
                    </div>
                )}

                {activeTab === "values" && (
                    <div className="p-6 max-w-3xl">
                        <ManualValuesEditor values={manualValues} onChange={setManualValues} />
                    </div>
                )}
            </PageCreate>
        </AccessGate>
    );
}


