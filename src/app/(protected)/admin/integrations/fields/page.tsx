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
import {
  listMetaFields,
  MetaFieldDefinition,
} from "@/lib/meta/api";
import { useMetaEntityType } from "@/lib/meta/hooks";
import { Plus } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { useTranslation } from "@/components/providers/i18n-provider";

// ... existing imports

const INTEGRATION_META_ENTITY_KEY = "integration_partner";
const INTEGRATION_META_ENTITY_TITLE = "Интеграции: Партнёры";

export default function IntegrationFieldsPage() {
  const router = useRouter();
  const { text } = useTranslation();

  const { entityType, loading: typeLoading } = useMetaEntityType(INTEGRATION_META_ENTITY_KEY, {
    autoCreate: true,
    title: INTEGRATION_META_ENTITY_TITLE // This title is likely for backend creation, keep as is or use constant
  });

  // ... (State and logic)
  const [fields, setFields] = useState<MetaFieldDefinition[]>([]);
  const [loadingFields, setLoadingFields] = useState(true);

  const reload = async () => {
    // ... same reload logic
    if (!entityType?.id) return;
    setLoadingFields(true);
    try {
      const nextFields = await listMetaFields(entityType.id);
      setFields(nextFields.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    } catch (e) {
      console.error(e);
      toast.error(text("integrations", "error_fields_load") || "Error loading fields"); // Suggest adding key
    } finally {
      setLoadingFields(false);
    }
  };

  useEffect(() => {
    if (entityType) {
      void reload();
    }
  }, [entityType]);

  const handleAddField = () => {
    router.push(`/admin/integrations/fields/create`);
  };

  const handleRowClick = (item: MetaFieldDefinition) => {
    router.push(`/admin/integrations/fields/${item.id}`);
  };

  const fieldRows: RegistryRowModel[] = useMemo(() => {
    return fields.map(field => {
      let showInProfile = true;
      try {
        if (field.optionsJson) {
          const opts = JSON.parse(field.optionsJson);
          showInProfile = opts.showInProfile ?? true;
        }
      } catch { }

      return {
        id: field.id,
        cells: [
          { type: "text", text: field.title, tone: "strong" },
          { type: "text", text: field.key },
          { type: "text", text: field.dataType },
          { type: "text", text: String(field.order ?? 0), align: "right" },
          { type: "text", text: showInProfile ? text("common", "yes") : text("common", "hidden"), tone: showInProfile ? "default" : "weak" },
          { type: "text", text: field.isSystem ? text("integrations", "system") : (field.isRequired ? text("common", "yes") : text("common", "no")) },
        ],
        onOpen: () => handleRowClick(field)
      };
    });
  }, [fields, text]);

  const columns: RegistryColumn[] = [
    { id: "title", label: text("integrations", "col_title"), width: "1fr" },
    { id: "key", label: text("integrations", "col_key"), width: "200px" },
    { id: "type", label: text("integrations", "col_type"), width: "150px" },
    { id: "order", label: text("integrations", "col_order"), width: "80px", align: "right" },
    { id: "visible", label: text("integrations", "col_visible"), width: "100px" },
    { id: "required", label: text("integrations", "col_required"), width: "80px" },
  ];

  const isLoading = typeLoading || loadingFields;

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_MANAGE]}>
      <PageDetail
        title={text("integrations", "fields_title")}
        onBack={() => router.push(`/admin/integrations`)}
        variant="transparent"
        isLoading={isLoading}
        breadcrumbs={[
          { text: text("common", "admin"), action: () => router.push("/admin") },
          { text: text("integrations", "title"), action: () => router.push("/admin/integrations") },
          { text: text("integrations", "fields_title"), current: true },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button size="l" view="action" onClick={handleAddField}>
              <Icon data={Plus} size={16} />
              {text("integrations", "add_field")}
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
                title={text("integrations", "not_found_title")}
                description={text("integrations", "not_found_desc")}
                action={<Button onClick={handleAddField}>{text("integrations", "add_field")}</Button>}
              />
            }
          />
        </div>
      </PageDetail>
    </AccessGate>
  );
}
