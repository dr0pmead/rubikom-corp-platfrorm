"use client";

import { useMetaEntityType } from "@/lib/meta/hooks";
import { Permissions } from "@/lib/access/permissions";
import { MetaFieldEditPage } from "@/components/rplus-ui/meta/MetaFieldEditPage";
import { useParams, useRouter } from "next/navigation";

const INTEGRATION_META_ENTITY_KEY = "integration_partner";
const INTEGRATION_META_ENTITY_TITLE = "Интеграции: Партнёры";

export default function EditIntegrationFieldPage() {
    const router = useRouter();
    const params = useParams();
    const fieldId = String(params?.fieldId ?? "");

    const { entityType, loading } = useMetaEntityType(INTEGRATION_META_ENTITY_KEY, {
        autoCreate: true,
        title: INTEGRATION_META_ENTITY_TITLE
    });

    if (loading) return <div>Загрузка...</div>;

    return (
        <MetaFieldEditPage
            entityTypeId={entityType?.id}
            fieldId={fieldId}
            backUrl="/admin/integrations/fields"
            breadcrumbs={[
                { text: "Администрирование", action: () => router.push("/admin") },
                { text: "Интеграции", action: () => router.push("/admin/integrations") },
                { text: "Поля", action: () => router.push("/admin/integrations/fields") },
            ]}
            pageTitle="Редактирование поля"
            features={{
                showProfileOption: true,
                showUiOptions: false
            }}
            permissions={[Permissions.INTEGRATIONS_MANAGE]}
        />
    );
}
