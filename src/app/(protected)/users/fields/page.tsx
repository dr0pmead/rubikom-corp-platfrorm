"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { Button } from "@/components/rplus-ui/Button";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import { getHrCustomFieldDefinitions } from "@/lib/hr/api";
import { Plus } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import type { HrCustomFieldDefinition } from "@/lib/hr/api/types";

export default function UserFieldsPage() {
    const router = useRouter();
    const [fields, setFields] = useState<HrCustomFieldDefinition[]>([]);
    const [loading, setLoading] = useState(true);

    const reload = async () => {
        setLoading(true);
        try {
            const data = await getHrCustomFieldDefinitions();
            setFields(data.filter((f) => f.isActive).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        } catch (e) {
            console.error(e);
            toast.error("Failed to load fields.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void reload();
    }, []);

    const handleAddField = () => {
        router.push("/users/fields/create");
    };

    const handleRowClick = (item: HrCustomFieldDefinition) => {
        router.push(`/users/fields/${item.id}`);
    };

    const fieldRows: RegistryRowModel[] = useMemo(() => {
        return fields.map(field => ({
            id: field.id,
            cells: [
                { type: "text", text: field.label, tone: "strong" },
                { type: "text", text: field.key },
                { type: "text", text: field.type },
                { type: "text", text: String(field.order ?? 0), align: "right" },
                { type: "text", text: field.required ? "Yes" : "No" },
            ],
            onClick: () => handleRowClick(field)
        }));
    }, [fields]);

    const columns: RegistryColumn[] = [
        { id: "title", label: "Title", width: "1fr" },
        { id: "key", label: "Key (ID)", width: "200px" },
        { id: "type", label: "Type", width: "150px" },
        { id: "order", label: "Sort", width: "80px", align: "right" },
        { id: "required", label: "Req.", width: "80px" },
    ];

    return (
        <AccessGate capability={[Permissions.USERS_MANAGE]}>
            <PageDetail
                title="User profile fields"
                onBack={() => router.push("/users")}
                variant="transparent"
                isLoading={loading}
                breadcrumbs={[
                    { text: "Users", action: () => router.push("/users") },
                    { text: "Fields", current: true },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <Button size="l" view="action" onClick={handleAddField}>
                            <Icon data={Plus} size={16} />
                            Add field
                        </Button>
                    </div>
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
                                description="This section shows fields used to build user profiles."
                                action={<Button onClick={handleAddField}>Create field</Button>}
                            />
                        }
                    />
                </div>
            </PageDetail>
        </AccessGate>
    );
}
