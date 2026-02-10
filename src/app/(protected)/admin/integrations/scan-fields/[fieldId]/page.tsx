"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageEdit } from "@/components/rplus-ui/crud/PageEdit";
import { Button } from "@/components/rplus-ui/Button";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import {
  getScanFieldsAdmin,
  createScanFieldOverlay,
  updateScanFieldOverlay,
  deleteScanFieldOverlay,
  getScanFieldSources,
  ScanFieldAdminItem,
  ScanFieldSourceCatalog
} from "@/lib/integration/api";
import { listMetaLists, listMetaFields, MetaFieldDefinition, MetaList } from "@/lib/meta/api";
import { TrashBin } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { useTranslation } from "@/components/providers/i18n-provider";
import { MotionDialog, MotionDialogContent, MotionDialogHeader, MotionDialogTitle, MotionDialogDescription } from "@/components/rplus-ui/dialog/MotionDialog";

const emptySourceCatalog: ScanFieldSourceCatalog = {
  groups: [],
  types: [],
  resolvers: [],
  userProfileFields: [],
  loyaltyProfileFields: [],
  metaFields: [],
  userMetaFields: [],
  partnerMetaFields: [],
  existingKeys: [],
};

function getResolverConfigFields(resolver: string) {
  switch (resolver) {
    case "profile":
    case "loyalty_profile":
    case "meta":
      return [{ key: "path", label: "Path" }];
    case "user_meta":
    case "partner_meta":
      return [{ key: "key", label: "Meta key" }];
    case "list_lookup":
      return [
        { key: "listKey", label: "List key" },
        { key: "matchField", label: "Match field" },
        { key: "valueField", label: "Value field" },
      ];
    default:
      return [];
  }
}

type SelectOption = { value: string; label: string };

const baseListValueFields: SelectOption[] = [
  { value: "title", label: "Title" },
  { value: "code", label: "Code" },
  { value: "externalId", label: "External ID" }
];

interface ScanFieldDetailsPageProps {
  params: {
    fieldId: string;
  };
}

export default function ScanFieldDetailsPage({ params }: ScanFieldDetailsPageProps) {
  const { fieldId } = params;
  // fieldId corresponds to the "key" of the scan field
  const isCreate = fieldId === "create";
  const router = useRouter();
  const { text } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [sources, setSources] = useState<ScanFieldSourceCatalog>(emptySourceCatalog);

  // Form State
  const [key, setKey] = useState("");
  const [title, setTitle] = useState("");
  const [group, setGroup] = useState("meta");
  const [type, setType] = useState("string");
  const [resolver, setResolver] = useState("profile");
  const [resolverConfig, setResolverConfig] = useState<Record<string, string>>({});
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const [isCustom, setIsCustom] = useState(true);
  const [metaLists, setMetaLists] = useState<MetaList[]>([]);
  const [listFields, setListFields] = useState<MetaFieldDefinition[]>([]);
  const [listFieldsLoading, setListFieldsLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const sourceData = await getScanFieldSources();
        setSources(sourceData);
        const lists = await listMetaLists();
        setMetaLists(lists.filter((item) => item.isActive));

        if (!isCreate) {
          const decodedKey = decodeURIComponent(fieldId);
          const adminData = await getScanFieldsAdmin();
          const found = adminData.items?.find(i => i.key === decodedKey);

          if (found) {
            setKey(found.key);
            setTitle(found.title);
            setGroup(found.group);
            setType(found.type);
            setResolver(found.resolver ?? "profile");
            setResolverConfig(found.resolverConfig ?? {});
            setDescription(found.description ?? "");
            setSortOrder(String(found.sortOrder ?? 0));
            setIsAdvanced(!!found.isAdvanced);
            setIsEnabled(found.isEnabled);
            setIsCustom(!!found.isCustom);
          } else {
            toast.error(text("common", "not_found") || "Field not found");
            router.push("/admin/integrations/scan-fields");
          }
        }
      } catch (e) {
        console.error(e);
        toast.error(text("common", "error_loading"));
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [fieldId, isCreate, router, text]);

  useEffect(() => {
    if (resolver !== "list_lookup") {
      setListFields([]);
      return;
    }

    const listKey = resolverConfig.listKey;
    if (!listKey) {
      setListFields([]);
      return;
    }

    const target = metaLists.find((item) => item.key === listKey);
    if (!target?.entityTypeId) {
      setListFields([]);
      return;
    }

    setListFieldsLoading(true);
    listMetaFields(target.entityTypeId)
      .then((fields) => setListFields(fields.filter((field) => field.isActive)))
      .finally(() => setListFieldsLoading(false));
  }, [resolver, resolverConfig.listKey, metaLists]);

  const handleSave = async () => {
    if (!key.trim()) {
      toast.error(text("integrations", "error_fields_required"));
      return;
    }

    setSaving(true);
    try {
      if (isCreate) {
        await createScanFieldOverlay({
          key: key.trim(),
          title: title.trim(),
          group,
          type,
          resolver,
          resolverConfig,
          description: description || null,
          sortOrder: parseInt(sortOrder) || 0,
          isAdvanced,
          isEnabled
        });
        toast.success(text("common", "created"));
      } else {
        await updateScanFieldOverlay(key, {
          title: title.trim(),
          group,
          type,
          resolver,
          resolverConfig,
          description: description || null,
          sortOrder: parseInt(sortOrder) || 0,
          isAdvanced,
          isEnabled
        });
        toast.success(text("common", "saved"));
      }
      router.push("/admin/integrations/scan-fields");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? text("common", "error_saving"));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setIsDeleting(true);
    try {
      await deleteScanFieldOverlay(key);
      toast.success(text("common", "deleted"));
      router.push("/admin/integrations/scan-fields");
    } catch (e: any) {
      toast.error(e?.message ?? text("common", "error_deleting"));
    } finally {
      setIsDeleting(false);
    }
  };

  const listOptions = useMemo<SelectOption[]>(() => {
    return metaLists.map((item) => ({ value: item.key, label: item.title }));
  }, [metaLists]);

  const listFieldOptions = useMemo<SelectOption[]>(() => {
    const base = baseListValueFields;
    if (listFields.length === 0) return base;
    const extras = listFields.map((field) => ({ value: field.key, label: field.title }));
    return [...base, ...extras];
  }, [listFields]);

  const userProfileOptions = useMemo<SelectOption[]>(() => {
    return sources.userProfileFields.map((item) => ({
      value: item.key,
      label: item.label || item.key
    }));
  }, [sources.userProfileFields]);

  const loyaltyProfileOptions = useMemo<SelectOption[]>(() => {
    return sources.loyaltyProfileFields.map((item) => ({
      value: item.key,
      label: item.label || item.key
    }));
  }, [sources.loyaltyProfileFields]);

  const metaProfileOptions = useMemo<SelectOption[]>(() => {
    return sources.metaFields.map((item) => ({
      value: item.key,
      label: item.label || item.key
    }));
  }, [sources.metaFields]);

  const userMetaOptions = useMemo<SelectOption[]>(() => {
    return sources.userMetaFields.map((item) => ({
      value: item.key,
      label: item.label || item.key
    }));
  }, [sources.userMetaFields]);

  const partnerMetaOptions = useMemo<SelectOption[]>(() => {
    return sources.partnerMetaFields.map((item) => ({
      value: item.key,
      label: item.label || item.key
    }));
  }, [sources.partnerMetaFields]);

  const existingKeyOptions = useMemo<SelectOption[]>(() => {
    return sources.existingKeys.map((item) => ({
      value: item.key,
      label: item.label || item.key
    }));
  }, [sources.existingKeys]);

  const configFields = useMemo((): { key: string; label: string; type: string; options?: SelectOption[]; loading?: boolean }[] => {
    if (resolver === "profile") {
      return [{ key: "path", label: "Profile field", type: "select", options: userProfileOptions }];
    }
    if (resolver === "loyalty_profile") {
      return [{ key: "path", label: "Loyalty field", type: "select", options: loyaltyProfileOptions }];
    }
    if (resolver === "meta") {
      return [{ key: "path", label: "Meta field", type: "select", options: metaProfileOptions }];
    }
    if (resolver === "user_meta") {
      return [{ key: "key", label: "User meta field", type: "select", options: userMetaOptions }];
    }
    if (resolver === "partner_meta") {
      return [{ key: "key", label: "Partner meta field", type: "select", options: partnerMetaOptions }];
    }
    if (resolver === "list_lookup") {
      return [
        { key: "listKey", label: "List", type: "select", options: listOptions },
        { key: "matchField", label: "Match field", type: "select", options: existingKeyOptions },
        { key: "valueField", label: "Value field", type: "select", options: listFieldOptions, loading: listFieldsLoading }
      ];
    }
    return getResolverConfigFields(resolver).map((field) => ({ ...field, type: "input" }));
  }, [
    resolver,
    userProfileOptions,
    loyaltyProfileOptions,
    metaProfileOptions,
    userMetaOptions,
    partnerMetaOptions,
    listOptions,
    listFieldOptions,
    existingKeyOptions,
    listFieldsLoading
  ]);

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_MANAGE]}>
      <PageEdit
        title={isCreate ? text("integrations", "create_field_title") : (title || key)}
        isLoading={loading}
        backUrl="/admin/integrations/scan-fields"
        actions={
          <>
            {!isCreate && (
              <Button view="flat" className="text-destructive" onClick={() => setConfirmDeleteOpen(true)}>
                <Icon data={TrashBin} size={16} />
              </Button>
            )}
            <Button view="action" disabled={saving} onClick={handleSave}>
              {saving ? text("common", "saving") : (isCreate ? text("common", "create") : text("common", "save"))}
            </Button>
          </>
        }
      >
        <div className="p-6 max-w-4xl mx-auto flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              value={key}
              onUpdate={setKey}
              label={text("integrations", "col_key")}
              placeholder="partner.meta.discount"
              disabled={!isCreate}
            />
            <Input
              value={title}
              onUpdate={setTitle}
              label={text("integrations", "col_title")}
              placeholder="Title"
            />

            <Select
              value={group}
              onChange={setGroup}
              label={text("integrations", "col_group") || "Group"}
              options={sources.groups.map(g => ({ value: g, label: g }))}
            />
            <Select
              value={type}
              onChange={setType}
              label={text("integrations", "col_type")}
              options={sources.types.map(t => ({ value: t, label: t }))}
              disabled={!isCreate && !isCustom}
            />

            <Select
              value={resolver}
              onChange={setResolver}
              label={text("integrations", "col_resolver") || "Resolver"}
              options={sources.resolvers.map(r => ({ value: r, label: r }))}
              disabled={!isCreate && !isCustom}
            />
            <Input
              value={sortOrder}
              onUpdate={setSortOrder}
              label={text("integrations", "col_order")}
              type="number"
              placeholder="0"
            />
          </div>

          <TextArea
            value={description}
            onUpdate={setDescription}
            label={text("common", "description")}
            placeholder="Description..."
            minRows={2}
          />

          {/* Resolver Config */}
          {configFields.length > 0 && (
            <div className="p-4 border rounded-lg bg-gray-50/50 dark:bg-gray-900/50 space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground uppercase">{text("integrations", "resolver_config") || "Resolver Config"}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {configFields.map(f => (
                  f.type === "select" ? (
                    <Select
                      key={f.key}
                      label={f.label}
                      value={resolverConfig[f.key] || ""}
                      onChange={(val) => setResolverConfig(prev => ({ ...prev, [f.key]: String(val) }))}
                      options={f.options ?? []}
                      placeholder={f.label}
                      disabled={f.loading === true}
                    />
                  ) : (
                    <Input
                      key={f.key}
                      label={f.label}
                      value={resolverConfig[f.key] || ""}
                      onUpdate={(val) => setResolverConfig(prev => ({ ...prev, [f.key]: String(val) }))}
                      placeholder={f.label}
                    />
                  )
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <SwitchCard
              checked={isEnabled}
              onUpdate={setIsEnabled}
              title={text("integrations", "col_enabled") || "Enabled"}
              description={text("integrations", "enabled_desc") || "Is field active"}
            />
            <SwitchCard
              checked={isAdvanced}
              onUpdate={setIsAdvanced}
              title={text("integrations", "col_advanced") || "Advanced"}
              description={text("integrations", "advanced_desc") || "Show only in advanced view"}
            />
          </div>
        </div>

        <MotionDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
          <MotionDialogContent>
            <MotionDialogHeader>
              <MotionDialogTitle>{text("integrations", "delete_field_confirm_title")}</MotionDialogTitle>
              <MotionDialogDescription>
                {text("integrations", "reset_field_confirm_desc") || "This will reset the field configuration to default or delete it if custom."}
              </MotionDialogDescription>
            </MotionDialogHeader>
            <div className="flex justify-end gap-2 mt-4">
              <Button view="flat" onClick={() => setConfirmDeleteOpen(false)}>
                {text("common", "cancel")}
              </Button>
              <Button view="action" className="bg-destructive hover:bg-destructive/90" disabled={isDeleting} onClick={handleReset}>
                {isDeleting ? text("common", "deleting") : text("common", "reset_delete")}
              </Button>
            </div>
          </MotionDialogContent>
        </MotionDialog>
      </PageEdit>
    </AccessGate>
  );
}
