"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Checkbox } from "@/components/rplus-ui/Checkbox";
import { ManualValuesEditor } from "@/components/rplus-ui/meta/ManualValuesEditor";
import { cn } from "@/lib/utils";
import {
    updateMetaField,
    deleteMetaField,
    listMetaFields,
    listMetaLists,
    MetaList,
    MetaFieldDefinition,
} from "@/lib/meta/api";
import { FIELD_REGISTRY, getFieldConfigComponent } from "@/components/rplus-ui/meta/FieldTypeRegistry";

interface MetaFieldEditPageProps {
    entityTypeId?: string;
    fieldId: string;
    backUrl: string;
    breadcrumbs: { text: string; action?: () => void; current?: boolean }[];
    pageTitle: string;
    features?: {
        showProfileOption?: boolean;
        showUiOptions?: boolean;
    };
    permissions?: string[];
}

export function MetaFieldEditPage({
    entityTypeId,
    fieldId,
    backUrl,
    breadcrumbs,
    pageTitle,
    features = {},
    permissions = [],
}: MetaFieldEditPageProps) {
    const router = useRouter();

    const [allLists, setAllLists] = useState<MetaList[]>([]);
    const [field, setField] = useState<MetaFieldDefinition | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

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
    const isReadOnlyField = field?.isSystem === true;
    const isLocked = isReadOnlyField || isSaving;

    const typeOptions = useMemo(() => {
        return FIELD_REGISTRY.map((type) => ({ value: type.key, label: type.label }));
    }, []);

    const reload = async () => {
        setLoading(true);
        try {
            const lists = await listMetaLists();
            setAllLists(lists);

            if (entityTypeId) {
                const fields = await listMetaFields(entityTypeId);
                const targetField = fields.find(f => f.id === fieldId);
                if (targetField) {
                    setField(targetField);
                    setTitle(targetField.title);
                    setKey(targetField.key);
                    setIsRequired(targetField.isRequired);
                    setDataType(targetField.dataType);
                    setSortOrder(targetField.order ?? 500);

                    try {
                        if (targetField.optionsJson) {
                            const opts = JSON.parse(targetField.optionsJson);
                            setDefaultValue(opts.defaultValue || "");
                            if (opts.showInProfile !== undefined) setShowInProfile(opts.showInProfile);
                            if (opts.behavior?.multiple !== undefined) setIsMultiple(opts.behavior.multiple === true);
                            else if (opts.multiple !== undefined) setIsMultiple(opts.multiple === true);

                            if (opts.ui) {
                                if (opts.ui.showInCreate !== undefined) setShowInCreate(opts.ui.showInCreate);
                                if (opts.ui.showInEdit !== undefined) setShowInEdit(opts.ui.showInEdit);
                                if (opts.ui.readOnlyCreate !== undefined) setReadOnlyCreate(opts.ui.readOnlyCreate);
                                if (opts.ui.readOnlyEdit !== undefined) setReadOnlyEdit(opts.ui.readOnlyEdit);
                                if (opts.ui.showInLink !== undefined) setShowInLink(opts.ui.showInLink);
                            }
                            if (opts.values && Array.isArray(opts.values)) {
                                setManualValues(opts.values);
                                if (targetField.dataType === "select") {
                                    setIsManualMode(true);
                                }
                            }
                        }
                    } catch { }

                    try {
                        if (targetField.dataType === "select" && targetField.referenceSourceJson) {
                            const ref = JSON.parse(targetField.referenceSourceJson);
                            if (ref.listId) {
                                setTargetListId(ref.listId);
                                setIsManualMode(false);
                            }
                        }
                    } catch { }
                }
            }

        } catch (e) {
            console.error(e);
            toast.error("Failed to load data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void reload();
    }, [entityTypeId, fieldId]);

    const handleSave = async () => {
        if (isReadOnlyField) {
            toast.error("System fields are read-only.");
            return;
        }
        if (!title.trim()) { toast.error("Title is required."); return; }
        if (!key.trim()) { toast.error("Key is required."); return; }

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

        const result = await updateMetaField(fieldId, {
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
            toast.error("Failed to save field.");
            return;
        }

        toast.success("Field saved.");
        router.push(backUrl);
    };

    const handleDelete = async () => {
        if (!fieldId) return;
        if (isReadOnlyField) {
            toast.error("System fields cannot be deleted.");
            return;
        }
        if (!confirm("Delete this field?")) return;
        setIsDeleting(true);
        const res = await deleteMetaField(fieldId);
        if (res.ok) {
            toast.success("Field deleted.");
            router.push(backUrl);
        } else {
            toast.error("Delete failed.");
            setIsDeleting(false);
        }
    };

    const ConfigComponent = getFieldConfigComponent(dataType);

    if (!loading && !field) return <div>Field not found</div>;

    useEffect(() => {
        if (dataType !== "select" || !isManualMode) {
            if (activeTab === "values") setActiveTab("settings");
        }
    }, [dataType, isManualMode, activeTab]);

    const content = (
        <PageDetail
            title={field?.title || pageTitle}
            onBack={() => router.push(backUrl)}
            variant="transparent"
            isLoading={loading}
            breadcrumbs={[
                ...breadcrumbs,
                { text: field?.title || "...", current: true }
            ]}
            actions={
                isReadOnlyField ? undefined : (
                    <div className="flex items-center gap-2">
                        <Button size="l" view="action" onClick={handleSave} disabled={isSaving}>Save</Button>
                        <Button size="l" view="outlined" className="text-destructive border-transparent hover:bg-destructive/10" onClick={handleDelete} disabled={isDeleting}>Delete</Button>
                    </div>
                )
            }
        >
            <div className="w-full flex flex-col min-h-full pb-12">
                <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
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
                            <h3 className="text-lg font-medium mb-6">Main settings</h3>

                            <div className="space-y-6">

                                <FormRow label="Title" required>
                                    <Input value={title} onUpdate={setTitle} placeholder="Example: Status" disabled={isLocked} />
                                </FormRow>

                                <FormRow label="Key (ID)" required description="Auto-generated from title">
                                    <Input value={key} onUpdate={setKey} disabled={field?.isSystem} placeholder="status_id" />
                                </FormRow>

                                <FormRow label="Required">
                                    <div className="flex items-center h-[36px]">
                                        <Checkbox checked={isRequired} onUpdate={setIsRequired} disabled={isLocked} />
                                    </div>
                                </FormRow>

                                <FormRow label="Multiple value">
                                    <div className="flex items-center h-[36px]">
                                        <Checkbox checked={isMultiple} onUpdate={setIsMultiple} disabled={isLocked} />
                                    </div>
                                </FormRow>
                                <FormRow label="Field type">
                                    <div className="flex flex-col gap-3 w-full">
                                        <Select
                                            value={dataType}
                                            onValueChange={setDataType}
                                            options={typeOptions}
                                            disabled={isLocked}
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
                                    <Input value={defaultValue} onUpdate={setDefaultValue} disabled={isLocked} />
                                </FormRow>

                                <FormRow label="Sort order">
                                    <Input type="number" value={String(sortOrder)} onUpdate={(v) => setSortOrder(Number(v))} disabled={isLocked} />
                                </FormRow>

                                <div className="h-px bg-border/50 my-4" />

                                {features.showProfileOption && (
                                    <FormRow label="Show in profile">
                                        <div className="flex items-center h-[36px]">
                                            <Checkbox checked={showInProfile} onUpdate={setShowInProfile} disabled={isLocked} />
                                        </div>
                                    </FormRow>
                                )}

                                {features.showUiOptions && (
                                    <>
                                        <FormRow label="Show in add form">
                                            <div className="flex items-center h-[36px]">
                                                <Checkbox checked={showInCreate} onUpdate={setShowInCreate} disabled={isLocked} />
                                            </div>
                                        </FormRow>

                                        <FormRow label="Show in edit form">
                                            <div className="flex items-center h-[36px]">
                                                <Checkbox checked={showInEdit} onUpdate={setShowInEdit} disabled={isLocked} />
                                            </div>
                                        </FormRow>

                                        <FormRow label="Read-only (add)">
                                            <div className="flex items-center h-[36px]">
                                                <Checkbox checked={readOnlyCreate} onUpdate={setReadOnlyCreate} disabled={isLocked} />
                                            </div>
                                        </FormRow>

                                        <FormRow label="Read-only (edit)">
                                            <div className="flex items-center h-[36px]">
                                                <Checkbox checked={readOnlyEdit} onUpdate={setReadOnlyEdit} disabled={isLocked} />
                                            </div>
                                        </FormRow>

                                        <FormRow label="In item link">
                                            <div className="flex items-center h-[36px]">
                                                <Checkbox checked={showInLink} onUpdate={setShowInLink} disabled={isLocked} />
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
                                disabled={isLocked}
                            />
                        </div>
                    )}
                </div>
            </div>
        </PageDetail>
    );

    if (permissions && permissions.length > 0) {
        return <AccessGate capability={permissions as any}>{content}</AccessGate>;
    }

    return content;
}
