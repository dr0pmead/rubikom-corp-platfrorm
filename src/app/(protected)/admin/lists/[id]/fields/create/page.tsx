"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Permissions } from "@/lib/access/permissions";
import { MetaFieldCreatePage } from "@/components/rplus-ui/meta/MetaFieldCreatePage";
import { listMetaLists, MetaList } from "@/lib/meta/api";

export default function CreateFieldPage() {
    const router = useRouter();
    const params = useParams();
    const id = String(params?.id ?? "");

    const [list, setList] = useState<MetaList | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const lists = await listMetaLists();
            const target = lists.find((item) => item.id === id) ?? null;
            setList(target);
            setLoading(false);
        };
        void load();
    }, [id]);

    if (!loading && !list) return <div>List not found</div>;
    if (loading) return <div>Loading...</div>;
    if (list?.isSystem) return <div>System list: fields are read-only.</div>;

    return (
        <MetaFieldCreatePage
            entityTypeId={list?.entityTypeId || undefined}
            backUrl={`/admin/lists/${id}/fields`}
            breadcrumbs={[
                { text: "Lists", action: () => router.push("/admin/lists") },
                { text: list?.title ?? "...", action: () => router.push(`/admin/lists/${id}`) },
                { text: "Fields", action: () => router.push(`/admin/lists/${id}/fields`) },
            ]}
            pageTitle="New field"
            features={{
                showProfileOption: false,
                showUiOptions: true,
            }}
            permissions={[Permissions.META_LISTS_MANAGE]}
        />
    );
}
