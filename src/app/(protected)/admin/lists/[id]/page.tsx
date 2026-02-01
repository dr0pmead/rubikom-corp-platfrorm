"use client";

import { useRouter, useParams } from "next/navigation";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { LayoutList } from "@gravity-ui/icons";

export default function ListDetailsPage() {
    const router = useRouter();
    const params = useParams();
    const id = String(params?.id ?? "");

    return (
        <AccessGate capability={[Permissions.META_LISTS_READ]}>
            <PageDetail
                title="Детали списка"
                onBack={() => router.push("/admin/lists")}
                breadcrumbs={[
                    { text: "Администрирование", action: () => router.push("/admin") },
                    { text: "Списки", action: () => router.push("/admin/lists") },
                    { text: "Детали", current: true },
                ]}
                variant="transparent"
            >
                <div className="flex-1 flex items-center justify-center min-h-[400px]">
                    <EmptyState
                        icon={LayoutList}
                        title="Страница в разработке"
                        description={`Детальный просмотр списка ${id} будет доступен позже.`}
                    />
                </div>
            </PageDetail>
        </AccessGate>
    );
}
