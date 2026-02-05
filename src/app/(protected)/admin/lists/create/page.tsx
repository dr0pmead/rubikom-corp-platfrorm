"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageCreate } from "@/components/rplus-ui/crud/PageCreate";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { createMetaList } from "@/lib/meta/api";

import { useTranslation } from "@/components/providers/i18n-provider";

export default function CreateListPage() {
    const router = useRouter();
    const { text } = useTranslation();
    const [title, setTitle] = useState("");
    const [key, setKey] = useState("");
    const [description, setDescription] = useState("");
    const [syncMode, setSyncMode] = useState("manual");
    const [isSaving, setIsSaving] = useState(false);

    const handleTitleChange = (val: string) => {
        setTitle(val);
        if (!val) {
            setKey("");
        } else if (!key || key.includes("_")) {
            const gen = val
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "_")
                .replace(/^_+|_+$/g, "")
                .replace(/_+/g, "_");
            setKey(gen);
        }
    };

    const handleSave = async () => {
        if (!title.trim()) { toast.error(text("lists", "title") + " " + text("common", "not_found")); return; }
        if (!key.trim()) { toast.error(text("lists", "key") + " " + text("common", "not_found")); return; }

        setIsSaving(true);
        const result = await createMetaList({
            key: key.trim(),
            title: title.trim(),
            description: description.trim() || undefined,
            syncMode
        });
        setIsSaving(false);

        if (!result.ok) {
            toast.error(text("lists", "create_error"));
            return;
        }

        toast.success(text("lists", "create_success"));
        router.push("/admin/lists");
    };

    return (
        <AccessGate capability={[Permissions.META_LISTS_MANAGE]}>
            <PageCreate
                title={text("lists", "create_new")}
                backUrl="/admin/lists"
                breadcrumbs={[
                    { text: text("lists", "title"), action: () => router.push("/admin/lists") },
                    { text: text("common", "create"), current: true },
                ]}
                onSave={handleSave}
                isSaving={isSaving}
            >
                <div className="flex items-center gap-1 border-b border-border/40 px-6 bg-card sticky top-0 z-10">
                    <button
                        className="px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px] border-brand-500 text-foreground"
                    >
                        {text("common", "settings")}
                    </button>
                </div>

                <div className="p-6">
                    <div className="space-y-6 max-w-2xl">
                        <FormRow label={text("common", "title")} required>
                            <Input value={title} onUpdate={handleTitleChange} placeholder="Example: Loyalty Levels" />
                        </FormRow>

                        <FormRow label={text("common", "key")} required description={text("lists", "key_helper")}>
                            <Input value={key} onUpdate={setKey} placeholder="loyalty_levels" />
                        </FormRow>

                        <FormRow label={text("lists", "sync_mode")}>
                            <Select
                                value={syncMode}
                                onValueChange={setSyncMode}
                                options={[
                                    { value: "manual", label: text("lists", "mode_manual") },
                                    { value: "synced", label: text("lists", "mode_synced") }
                                ]}
                            />
                        </FormRow>

                        <FormRow label={text("common", "description")}>
                            <Input value={description} onUpdate={setDescription} placeholder={text("lists", "description")} />
                        </FormRow>
                    </div>
                </div>
            </PageCreate>
        </AccessGate>
    );
}