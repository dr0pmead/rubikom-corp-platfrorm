"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { PageCreate } from "@/components/rplus-ui/crud/PageCreate";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Checkbox } from "@/components/rplus-ui/Checkbox";
import { ManualValuesEditor } from "@/components/rplus-ui/meta/ManualValuesEditor";
import { cn } from "@/lib/utils";
import {
    createMetaField,
    listMetaLists,
    MetaList,
} from "@/lib/meta/api";
import { FIELD_REGISTRY, getFieldConfigComponent } from "@/components/rplus-ui/meta/FieldTypeRegistry";

interface MetaFieldCreatePageProps {
    entityTypeId?: string;
    backUrl: string;
    breadcrumbs: { text: string; action?: () => void; current?: boolean }[];
    pageTitle: string;
    features?: {
        showProfileOption?: boolean;
        showUiOptions?: boolean;
    };
    permissions?: string[];
}

export function MetaFieldCreatePage({
    entityTypeId,
    backUrl,
    breadcrumbs,
    pageTitle,
    features = {},
    permissions = [],
}: MetaFieldCreatePageProps) {
    const router = useRouter();

    const [allLists, setAllLists] = useState<MetaList[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    const [activeTab, setActiveTab] = useState<"settings" | "values">("settings");

    const [title, setTitle] = useState("");
    const [key, setKey] = useState("");
    const [isRequired, setIsRequired] = useState(false);
    const [isMultiple, setIsMultiple] = useState(false);
    const [dataType, setDataType] = useState("text");
    const [defaultValue, setDefaultValue] = useState("");
    const [sortOrder, setSortOrder] = useState(500);

    const [targetListId, setTargetListId] = useState("");
    const [isManualMode, setIsManualMode] = useState(false);
    const [manualValues, setManualValues] = useState<string[]>([]);

    const [showInProfile, setShowInProfile] = useState(true);
    const [showInCreate, setShowInCreate] = useState(true);
    const [showInEdit, setShowInEdit] = useState(true);
    const [readOnlyCreate, setReadOnlyCreate] = useState(false);
    const [readOnlyEdit, setReadOnlyEdit] = useState(false);
    const [showInLink, setShowInLink] = useState(false);

    const typeOptions = useMemo(() => {
        return FIELD_REGISTRY.map((type) => ({ value: type.key, label: type.label }));
    }, []);

    useEffect(() => {
        const load = async () => {
            try {
                const lists = await listMetaLists();
                setAllLists(lists);
            } catch (e) {
                console.error(e);
            }
        };
        void load();
    }, []);

    const handleTitleChange = (val: string) => {
        setTitle(val);
        if (!val) {
            setKey("");
            return;
        }
        const slug = val
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "")
            .replace(/_+/g, "_");
        setKey(slug);
    };

    const handleSave = async () => {
        if (!title.trim()) { toast.error("Title is required."); return; }
        if (!key.trim()) { toast.error("Key is required."); return; }
        if (!entityTypeId) { toast.error("Configuration error: missing entity type."); return; }

        let referenceSourceJson = null;
        let optionsValues = null;

        if (dataType === "select") {
            if (isManualMode) {
                optionsValues = manualValues;
            } else {
                if (!targetListId) {
                    toast.error("Select a list or enable manual values.");
                    return;
                }
                const targetL = allLists.find(l => l.id === targetListId);
                if (targetL) {
                    referenceSourceJson = JSON.stringify({
                        source: "list",
                        listId: targetListId,
                        listKey: targetL.key
                    });
                }
            }
        }

        setIsSaving(true);

        const optionsPayload: any = {
            defaultValue: defaultValue || undefined,
            values: optionsValues,
            multiple: isMultiple,
        };

        if (features.showProfileOption) {
            optionsPayload.showInProfile = showInProfile;
        }

        if (features.showUiOptions) {
            optionsPayload.ui = {
                showInCreate,
                showInEdit,
                readOnlyCreate,
                readOnlyEdit,
                showInLink
            };
        }

        const result = await createMetaField({
            entityTypeId: entityTypeId,
            key: key.trim(),
            title: title.trim(),
            dataType,
            order: Number(sortOrder),
            isRequired,
            isActive: true,
            optionsJson: JSON.stringify(optionsPayload),
            referenceSourceJson
        });

        setIsSaving(false);

        if (!result.ok) {
            toast.error("Failed to create field.");
            return;
        }

        toast.success("Field created.");
        router.push(backUrl);
    };

    const ConfigComponent = getFieldConfigComponent(dataType);

    useEffect(() => {
        if (dataType !== "select" || !isManualMode) {
            if (activeTab === "values") setActiveTab("settings");
        }
    }, [dataType, isManualMode, activeTab]);

    const pageCreateContent = (
        <PageCreate
            title={pageTitle}
            backUrl={backUrl}
            breadcrumbs={[
                ...breadcrumbs,
                { text: pageTitle, current: true }
            ]}
            onSave={handleSave}
            isSaving={isSaving}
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
                {(dataType === "select" && isManualMode) && (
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
                <div className="p-6">
                    <div className="space-y-6">

                        <FormRow label="Title" required>
                            <Input value={title} onUpdate={handleTitleChange} placeholder="Example: Status" />
                        </FormRow>
                        <FormRow label="Key (ID)" required description="Auto-generated from title">
                            <Input value={key} onUpdate={setKey} placeholder="status_id" />
                        </FormRow>

                        <FormRow label="Required">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={isRequired} onUpdate={setIsRequired} />
                            </div>
                        </FormRow>

                        <FormRow label="Multiple value">
                            <div className="flex items-center h-[36px]">
                                <Checkbox checked={isMultiple} onUpdate={setIsMultiple} />
                            </div>
                        </FormRow>

                        <FormRow label="Field type">
                            <div className="flex flex-col gap-3 w-full">
                                <Select
                                    value={dataType}
                                    onValueChange={setDataType}
                                    options={typeOptions}
                                />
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

                        <FormRow label="Default value">
                            <Input value={defaultValue} onUpdate={setDefaultValue} />
                        </FormRow>

                        <FormRow label="Sort order">
                            <Input type="number" value={String(sortOrder)} onUpdate={(v) => setSortOrder(Number(v))} />
                        </FormRow>

                        <div className="h-px bg-border/50 my-4" />

                        {features.showProfileOption && (
                            <FormRow label="Show in profile">
                                <div className="flex items-center h-[36px]">
                                    <Checkbox checked={showInProfile} onUpdate={setShowInProfile} />
                                </div>
                            </FormRow>
                        )}

                        {features.showUiOptions && (
                            <>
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
                            </>
                        )}
                    </div>
                </div>
            )}

            {activeTab === "values" && (
                <div className="p-6">
                    <ManualValuesEditor
                        values={manualValues}
                        onChange={setManualValues}
                    />
                </div>
            )}
        </PageCreate>
    );

    if (permissions && permissions.length > 0) {
        return <AccessGate capability={permissions as any}>{pageCreateContent}</AccessGate>;
    }

    return pageCreateContent;
}
