"use client";

import { useMetaEntityType } from "@/lib/meta/hooks";
import { Permissions } from "@/lib/access/permissions";
import { MetaFieldCreatePage } from "@/components/rplus-ui/meta/MetaFieldCreatePage";
import { useRouter } from "next/navigation";

const INTEGRATION_META_ENTITY_KEY = "integration_partner";
const INTEGRATION_META_ENTITY_TITLE = "Интеграции: Партнёры";

export default function CreateIntegrationFieldPage() {
    const router = useRouter();
    const { entityType, loading } = useMetaEntityType(INTEGRATION_META_ENTITY_KEY, {
        autoCreate: true,
        title: INTEGRATION_META_ENTITY_TITLE
    });

    if (loading) return <div>Загрузка...</div>;

    return (
        <MetaFieldCreatePage
            entityTypeId={entityType?.id}
            backUrl="/admin/integrations/fields"
            breadcrumbs={[
                { text: "Администрирование", action: () => router.push("/admin") },
                { text: "Интеграции", action: () => router.push("/admin/integrations") },
                { text: "Поля", action: () => router.push("/admin/integrations/fields") },
            ]}
            pageTitle="Новое поле"
            features={{
                showProfileOption: true,
                showUiOptions: false
            }}
            permissions={[Permissions.INTEGRATIONS_MANAGE]}
        />
    );
}
