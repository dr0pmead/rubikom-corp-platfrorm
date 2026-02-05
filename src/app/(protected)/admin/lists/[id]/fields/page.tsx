"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { Button } from "@/components/rplus-ui/Button";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import {
    deleteMetaField,
    listMetaFields,
    listMetaLists,
    MetaFieldDefinition,
    MetaList,
} from "@/lib/meta/api";
import { Plus } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { useAuthStore } from "@/lib/auth/store";

export default function ListFieldsPage() {
    const router = useRouter();
    const params = useParams();
    const id = String(params?.id ?? "");

    const [list, setList] = useState<MetaList | null>(null);
    const [fields, setFields] = useState<MetaFieldDefinition[]>([]);
    const [loading, setLoading] = useState(true);

    const reload = async () => {
        setLoading(true);
        const lists = await listMetaLists();
        const target = lists.find((item) => item.id === id) ?? null;
        setList(target);

        if (target?.entityTypeId) {
            const nextFields = await listMetaFields(target.entityTypeId);
            setFields(nextFields.filter((field) => field.isActive).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        } else {
            setFields([]);
        }
        setLoading(false);
    };

    useEffect(() => {
        void reload();
    }, [id]);

    const permissions = useAuthStore((s) => s.permissions);
    const isRoot = permissions.includes("*");
    // System list is locked for non-root users
    const isSystemLocked = list?.isSystem === true && !isRoot;

    const handleAddField = () => {
        if (isSystemLocked) return;
        router.push(`/admin/lists/${id}/fields/create`);
    };

    const handleRowClick = (item: MetaFieldDefinition) => {
        router.push(`/admin/lists/${id}/fields/${item.id}`);
    };

    const fieldRows: RegistryRowModel[] = useMemo(() => {
        return fields.map((field) => ({
            id: field.id,
            cells: [
                { type: "text", text: field.title, tone: "strong" },
                { type: "text", text: field.key },
                { type: "text", text: field.dataType },
                { type: "text", text: String(field.order ?? 0), align: "right" },
                { type: "text", text: field.isRequired ? "Yes" : "No" },
            ],
            onClick: () => handleRowClick(field),
        }));
    }, [fields]);

    const columns: RegistryColumn[] = [
        { id: "title", label: "Title", width: "1fr" },
        { id: "key", label: "Key (ID)", width: "200px" },
        { id: "type", label: "Type", width: "150px" },
        { id: "order", label: "Sort", width: "80px", align: "right" },
        { id: "required", label: "Req.", width: "80px" },
    ];

    if (!loading && !list) {
        return (
            <AccessGate capability={[Permissions.META_LISTS_READ]}>
                <PageDetail
                    title="List not found"
                    onBack={() => router.push("/admin/lists")}
                    variant="transparent"
                >
                    <div className="flex-1 flex items-center justify-center min-h-[400px]">
                        <EmptyState
                            title="List not found"
                            description="Check the link or go back to the lists catalog."
                        />
                    </div>
                </PageDetail>
            </AccessGate>
        );
    }

    return (
        <AccessGate capability={[Permissions.META_LISTS_MANAGE]}>
            <PageDetail
                title={`Field settings: ${list?.title ?? "..."}`}
                onBack={() => router.push(`/admin/lists/${id}`)}
                variant="transparent"
                isLoading={loading}
                breadcrumbs={[
                    { text: "Lists", action: () => router.push("/admin/lists") },
                    { text: list?.title ?? "...", action: () => router.push(`/admin/lists/${id}`) },
                    { text: "Fields", current: true },
                ]}
                actions={
                    isSystemLocked ? undefined : (
                        <div className="flex items-center gap-2">
                            <Button size="l" view="action" onClick={handleAddField}>
                                <Icon data={Plus} size={16} />
                                Add field
                            </Button>
                        </div>
                    )
                }
            >
                <div className="flex-1 flex flex-col min-h-0 pb-8">
                    <RegistryTable
                        columns={columns}
                        rows={fieldRows}
                        className="border-0 rounded-none sm:border sm:rounded-lg"
                        emptyState={
                            <EmptyState
                                title="No fields"
                                description="No fields configured for this list yet."
                                action={
                                    isSystemLocked
                                        ? undefined
                                        : <Button onClick={handleAddField}>Create field</Button>
                                }
                            />
                        }
                    />
                </div>
            </PageDetail>
        </AccessGate>
    );
}
