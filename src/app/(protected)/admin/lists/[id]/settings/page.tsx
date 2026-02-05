"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageEdit } from "@/components/rplus-ui/crud/PageEdit";
import { FormRow } from "@/components/rplus-ui/FormRow";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { Button } from "@/components/rplus-ui/Button";
import { listMetaLists, updateMetaList, deleteMetaList, MetaList } from "@/lib/meta/api";
import { useAuthStore } from "@/lib/auth/store";

import { useTranslation } from "@/components/providers/i18n-provider";

export default function ListSettingsPage() {
    const router = useRouter();
    const params = useParams();
    const id = String(params?.id ?? "");
    const { text } = useTranslation();

    const [list, setList] = useState<MetaList | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [syncMode, setSyncMode] = useState("manual");

    const reload = async () => {
        setLoading(true);
        const lists = await listMetaLists();
        const target = lists.find((item) => item.id === id) ?? null;
        setList(target);

        if (target) {
            setTitle(target.title);
            setDescription(target.description ?? "");
            setSyncMode(target.syncMode ?? "manual");
        }
        setLoading(false);
    };

    useEffect(() => {
        void reload();
    }, [id]);

    const permissions = useAuthStore((s) => s.permissions);
    const isRoot = permissions.includes("*");
    // isRoot can edit any system list
    const isSystemList = list?.isSystem === true && !isRoot;

    const handleSave = async () => {
        if (!list) return;
        if (isSystemList) {
            toast.error(text("lists", "system_readonly"));
            return;
        }
        if (!title.trim()) {
            toast.error(text("lists", "title") + " " + text("common", "not_found"));
            return;
        }

        setIsSaving(true);
        const result = await updateMetaList(id, {
            title: title.trim(),
            description: description.trim() || null,
            syncMode,
        });
        setIsSaving(false);

        if (!result.ok) {
            toast.error(text("lists", "update_error"));
            return;
        }

        toast.success(text("lists", "update_success"));
        router.push(`/admin/lists/${id}`);
    };

    const handleDelete = async () => {
        if (!list) return;
        if (isSystemList) {
            toast.error(text("lists", "system_delete_error"));
            return;
        }
        const confirmed = window.confirm(text("lists", "delete_confirm"));
        if (!confirmed) return;

        setIsDeleting(true);
        const result = await deleteMetaList(id);
        setIsDeleting(false);

        if (!result.ok) {
            toast.error(text("lists", "delete_error"));
            return;
        }

        toast.success(text("lists", "delete_success"));
        router.push("/admin/lists");
    };

    if (!loading && !list) {
        return (
            <EmptyState
                title={text("lists", "list_not_found")}
                description={text("lists", "check_link_or_back")}
                action={<Button onClick={() => router.push("/admin/lists")}>{text("common", "back_to_list")}</Button>}
            />
        );
    }

    return (
        <AccessGate capability={[Permissions.META_LISTS_MANAGE]}>
            <PageEdit
                title={`${text("lists", "list_settings")}: ${list?.title ?? "..."}`}
                backUrl={`/admin/lists/${id}`}
                breadcrumbs={[
                    { text: text("lists", "title"), action: () => router.push("/admin/lists") },
                    { text: list?.title ?? "...", action: () => router.push(`/admin/lists/${id}`) },
                    { text: text("common", "settings"), current: true },
                ]}
                onSave={handleSave}
                isSaving={isSaving}
                onDelete={isSystemList ? undefined : handleDelete}
                isDeleting={isSystemList ? false : isDeleting}
                isLoading={loading}
            >
                <div className="flex items-center gap-1 border-b border-border/40 px-6 bg-card sticky top-0 z-10">
                    <button
                        className="px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px] border-brand-500 text-foreground"
                    >
                        {text("common", "basic_settings")}
                    </button>
                </div>

                <div className="p-6">
                    <div className="space-y-6 max-w-2xl">
                        <FormRow label={`${text("common", "key")} (System)`} description={text("lists", "key_system_helper")}>
                            <Input value={list?.key ?? ""} disabled />
                        </FormRow>

                        <FormRow label={text("common", "title")} required>
                            <Input value={title} onUpdate={setTitle} disabled={isSystemList} />
                        </FormRow>

                        <FormRow label={text("lists", "sync_mode")}>
                            <Select
                                value={syncMode}
                                onValueChange={setSyncMode}
                                options={[
                                    { value: "manual", label: text("lists", "mode_manual") },
                                    { value: "synced", label: text("lists", "mode_synced") },
                                ]}
                                disabled={isSystemList}
                            />
                        </FormRow>

                        <FormRow label={text("common", "description")}>
                            <Input value={description} onUpdate={setDescription} disabled={isSystemList} />
                        </FormRow>
                    </div>
                </div>
            </PageEdit>
        </AccessGate>
    );
}
