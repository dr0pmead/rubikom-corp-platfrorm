"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { Button } from "@/components/rplus-ui/Button";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { RegistryColumn, RegistryRowModel, RegistryCell } from "@/components/rplus-ui/registry/types";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { useAuthStore } from "@/lib/auth/store";
import {
  deleteMetaListItem,
  listMetaFields,
  listMetaListItems,
  listMetaLists,
  MetaFieldDefinition,
  MetaList,
  MetaListItem,
} from "@/lib/meta/api";
import { Gear, Plus, TrashBin, LayoutList } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";

function parseValueJson(json?: string | null) {
  if (!json) return {};
  try {
    return JSON.parse(json) as Record<string, any>;
  } catch {
    return {};
  }
}

function parseFieldOptions(field: MetaFieldDefinition): Record<string, any> {
  if (!field.optionsJson) return {};
  try {
    return JSON.parse(field.optionsJson) as Record<string, any>;
  } catch {
    return {};
  }
}

function getUiOptions(field: MetaFieldDefinition) {
  const options = parseFieldOptions(field);
  const ui = options.ui ?? {};
  return {
    showInLink: ui.showInLink === true,
  };
}

function formatCellValue(value: any): string {
  if (value === null || value === undefined) return "-";
  if (Array.isArray(value)) return value.map((item) => String(item)).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

import { useTranslation } from "@/components/providers/i18n-provider";

export default function ListDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params?.id ?? "");
  const { text } = useTranslation();

  const [list, setList] = useState<MetaList | null>(null);
  const [fields, setFields] = useState<MetaFieldDefinition[]>([]);
  const [items, setItems] = useState<MetaListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const isSystemList = list?.isSystem === true;
  const { permissions } = useAuthStore((state) => state);
  const isRoot = permissions.includes("*");
  // isRoot can edit any system list, otherwise only loyalty_levels is editable
  const isSystemListReadOnly = isSystemList && list?.key !== "loyalty_levels" && !isRoot;

  const canManage = isRoot || permissions.includes(Permissions.META_LISTS_MANAGE);

  const reload = async () => {
    setLoading(true);
    const lists = await listMetaLists();
    const target = lists.find((item) => item.id === id) ?? null;
    setList(target);

    if (target?.entityTypeId) {
      const nextFields = await listMetaFields(target.entityTypeId);
      setFields(nextFields);
    } else {
      setFields([]);
    }

    const nextItems = await listMetaListItems(id);
    setItems(nextItems);
    setLoading(false);
  };

  useEffect(() => {
    void reload();
  }, [id]);

  const removeItem = async (itemId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    const confirmed = window.confirm(text("lists", "delete_item_confirm"));
    if (!confirmed) return;

    const result = await deleteMetaListItem(itemId);
    if (!result.ok) {
      toast.error(text("lists", "delete_error"));
      return;
    }
    toast.success(text("lists", "item_deleted"));
    await reload();
  };

  const listItemRows: RegistryRowModel[] = useMemo(() => {
    const orderedFields = fields
      .filter((field) => field.isActive)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const linkFields = orderedFields.filter((field) => getUiOptions(field).showInLink);
    const displayFields = linkFields.length > 0 ? linkFields : orderedFields;

    return items.map((item) => {
      const values = parseValueJson(item.valueJson);

      const dynamicCells: RegistryCell[] = displayFields.map((field) => {
        // For 'name' field, fallback to item.title if not in valueJson
        let val = values[field.key];
        if (field.key === "name" && (val === undefined || val === null || val === "")) {
          val = item.title;
        }
        const cellText = formatCellValue(val);
        return { type: "text", text: cellText, tone: "default" };
      });

      const cells: RegistryCell[] = [
        { type: "text", text: item.code, tone: "strong" },
        ...dynamicCells,
        { type: "text", text: item.isActive ? text("common", "active") : text("common", "disabled"), tone: item.isActive ? "default" : "muted" },
        { type: "text", text: String(item.order ?? 0), tone: "muted", align: "right" },
      ];

      return {
        id: item.id,
        cells,
        // No row actions - click row to edit
        onOpen: () => router.push(`/admin/lists/${id}/items/${item.id}`),
      };
    });
  }, [items, fields, id, router, isSystemList, text]);

  const listItemColumns: RegistryColumn[] = useMemo(() => {
    const orderedFields = fields
      .filter((field) => field.isActive)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const linkFields = orderedFields.filter((field) => getUiOptions(field).showInLink);
    const displayFields = linkFields.length > 0 ? linkFields : orderedFields;
    const dynamicCols: RegistryColumn[] = displayFields.map((field) => ({
      id: field.key,
      label: field.title,
      width: "minmax(100px, 1fr)",
    }));

    return [
      { id: "code", label: text("common", "code"), width: "minmax(80px, auto)" },
      ...dynamicCols,
      { id: "status", label: text("common", "status"), width: "120px" },
      { id: "order", label: text("common", "sort"), width: "100px", align: "right" },
    ];
  }, [fields, text]);

  if (!loading && !list) {
    return (
      <AccessGate capability={[Permissions.META_LISTS_READ]}>
        <PageDetail
          title={text("lists", "list_not_found")}
          onBack={() => router.push("/admin/lists")}
          variant="transparent"
        >
          <div className="flex-1 flex items-center justify-center min-h-[400px]">
            <EmptyState
              title={text("lists", "list_not_found")}
              description={text("lists", "check_link_or_back")}
            />
          </div>
        </PageDetail>
      </AccessGate>
    );
  }

  return (
    <AccessGate capability={[Permissions.META_LISTS_READ]}>
      <PageDetail
        title={list?.title ?? "List"}
        onBack={() => router.push("/admin/lists")}
        variant="transparent"
        isLoading={loading}
        breadcrumbs={[
          { text: text("lists", "title"), action: () => router.push("/admin/lists") },
          { text: list?.title ?? "...", current: true },
        ]}
        actions={
          isSystemListReadOnly ? undefined : (
            <div className="flex items-center gap-2">
              {!isSystemList && (
                <>
                  <ActionMenu
                    align="end"
                    side="bottom"
                    trigger={
                      <Button
                        view="flat"
                        size="l"
                        className="h-[40px] w-[40px] p-0 flex items-center justify-center text-muted-foreground hover:text-foreground"
                        title={text("common", "settings")}
                      >
                        <Icon data={Gear} size={18} />
                      </Button>
                    }
                    items={[
                      [
                        ...(canManage ? [{
                          label: text("lists", "configure_fields"),
                          icon: LayoutList,
                          onClick: () => router.push(`/admin/lists/${id}/fields`),
                        }] : []),
                        ...(canManage ? [{
                          label: text("lists", "list_settings"),
                          icon: Gear,
                          onClick: () => router.push(`/admin/lists/${id}/settings`),
                        }] : []),
                      ],
                    ]}
                  />

                  <div className="w-px h-6 bg-border/50 mx-2" />
                </>
              )}

              <Button size="l" view="action" onClick={() => router.push(`/admin/lists/${id}/create`)}>
                <Icon data={Plus} size={16} />
                {text("lists", "add_item")}
              </Button>
            </div>
          )
        }
      >
        <RegistryTable
          columns={listItemColumns}
          rows={listItemRows}
          className="h-full border-0"
          emptyState={
            <EmptyState
              title={text("lists", "no_items")}
              description={text("lists", "no_items_desc")}
              icon={LayoutList}
              action={
                isSystemListReadOnly
                  ? undefined
                  : <Button onClick={() => router.push(`/admin/lists/${id}/create`)}>{text("lists", "create_item")}</Button>
              }
            />
          }
        />
      </PageDetail>
    </AccessGate>
  );
}
