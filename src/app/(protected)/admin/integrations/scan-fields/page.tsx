"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { RegistryColumn, RegistryRowModel } from "@/components/rplus-ui/registry/types";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { PageDrawer } from "@/components/rplus-ui/crud/PageDrawer";
import { ScanFieldForm } from "./ScanFieldForm";
import {
  deleteUnknownScanFields,
  getScanFieldsAdmin,
  getScanFieldSources,
  createScanFieldOverlay,
  updateScanFieldOverlay,
  deleteScanFieldOverlay,
  ScanFieldAdminItem,
  ScanFieldSourceCatalog,
} from "@/lib/integration/api";
import { Gear, Plus, TrashBin, ArrowLeft } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { useTranslation } from "@/components/providers/i18n-provider";
import { MotionDialog, MotionDialogContent, MotionDialogHeader, MotionDialogTitle, MotionDialogDescription } from "@/components/ui/motion-dialog";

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

export default function ScanFieldsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { text } = useTranslation();

  const [fields, setFields] = useState<ScanFieldAdminItem[]>([]);
  const [unknownKeys, setUnknownKeys] = useState<string[]>([]);
  const [sources, setSources] = useState<ScanFieldSourceCatalog>(emptySourceCatalog);
  const [loading, setLoading] = useState(true);

  // Drawer & Editing State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<Partial<ScanFieldAdminItem> | null>(null);
  const [isCreate, setIsCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const reload = async () => {
    setLoading(true);
    try {
      const [data, sourceData] = await Promise.all([
        getScanFieldsAdmin(),
        getScanFieldSources()
      ]);
      setFields(data.items ?? []);
      setUnknownKeys(data.unknownKeys ?? []);
      setSources(sourceData);
      return data.items ?? [];
    } catch (e) {
      console.error(e);
      toast.error(text("integrations", "error_fields_load") || "Failed to load fields");
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial load + Deep link handling
    console.log("ScanFieldsPage: Initializing reload...");
    reload().then((loadedFields) => {
      const openKey = searchParams?.get("open");
      console.log("ScanFieldsPage: Loaded fields:", loadedFields.length);
      console.log("ScanFieldsPage: Search param 'open':", openKey);

      if (openKey && loadedFields.length > 0) {
        const found = loadedFields.find(f => f.key === openKey);
        console.log("ScanFieldsPage: Found field:", found);

        if (found) {
          console.log("ScanFieldsPage: Opening drawer for field:", found.key);
          handleRowClick(found);
        } else {
          console.warn("ScanFieldsPage: Field not found for key:", openKey);
        }
      }
    });
  }, [searchParams]);

  const handleAddField = () => {
    setIsCreate(true);
    setActiveItem({
      isEnabled: true,
      group: "meta",
      type: "string",
      resolver: "profile",
      sortOrder: 0,
      isAdvanced: false,
      isCustom: true
    });
    setDrawerOpen(true);
  };

  const handleRowClick = (item: ScanFieldAdminItem) => {
    console.log("ScanFieldsPage: handleRowClick called for item:", item.key);
    setIsCreate(false);
    setActiveItem({ ...item }); // Clone to avoid direct mutation
    setDrawerOpen(true);
  };
  // Handles
  const handleCleanupUnknown = async () => {
    if (!window.confirm("Are you sure you want to remove all unknown keys?")) return;
    setLoading(true);
    try {
      await deleteUnknownScanFields();
      await reload();
      toast.success(text("common", "delete_success"));
    } catch (e) {
      toast.error(text("common", "error_delete"));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!activeItem) return;
    if (!activeItem.key || !activeItem.key.trim()) {
      toast.error(text("integrations", "field_key_required") || "Field key is required.");
      return;
    }
    setSaving(true);
    try {
      if (isCreate) {
        await createScanFieldOverlay(activeItem as ScanFieldAdminItem);
      } else {
        await updateScanFieldOverlay(activeItem.key!, activeItem as ScanFieldAdminItem);
      }
      await reload();
      setDrawerOpen(false);
      toast.success(isCreate ? text("common", "create_success") : text("common", "update_success"));
    } catch (e) {
      toast.error(text("common", "error_save"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeItem?.key) return;
    setIsDeleting(true);
    try {
      await deleteScanFieldOverlay(activeItem.key);
      await reload();
      setDrawerOpen(false);
      setConfirmDeleteOpen(false);
      toast.success(text("common", "delete_success"));
    } catch (e) {
      toast.error(text("common", "error_delete"));
    } finally {
      setIsDeleting(false);
    }
  };

  // ... existing code ...

  const rows: RegistryRowModel[] = useMemo(() => {
    return fields.map(field => ({
      id: field.key,
      cells: [
        { type: "text", text: field.title || field.key, tone: "strong" },
        { type: "text", text: field.key },
        { type: "text", text: field.group },
        { type: "text", text: field.type },
        { type: "text", text: field.resolver },
        { type: "text", text: String(field.sortOrder ?? 0), align: "right" },
        { type: "text", text: field.isAdvanced ? text("common", "yes") : "" },
        { type: "text", text: field.isEnabled ? text("common", "yes") : text("common", "no"), tone: field.isEnabled ? "default" : "critical" },
      ],
      onOpen: () => {
        console.log("ScanFieldsPage: Row callback triggered for:", field.key);
        handleRowClick(field);
      }
    }));
  }, [fields, text]);

  // Debug: Log generated rows to verify IDs and structure
  useEffect(() => {
    if (rows.length > 0) {
      console.log("ScanFieldsPage: Generated rows:", rows.map(r => ({ id: r.id, hasOnOpen: !!r.onOpen })));
    }
  }, [rows]);

  const columns: RegistryColumn[] = useMemo(() => [
    { id: "title", label: text("integrations", "col_title"), width: "1fr" },
    { id: "key", label: text("integrations", "col_key"), width: "200px" },
    { id: "group", label: text("integrations", "col_group") || "Group", width: "120px" },
    { id: "type", label: text("integrations", "col_type"), width: "100px" },
    { id: "resolver", label: text("integrations", "col_resolver") || "Resolver", width: "120px" },
    { id: "order", label: text("integrations", "col_order"), width: "80px", align: "right" },
    { id: "advanced", label: text("integrations", "col_advanced") || "Adv.", width: "80px" },
    { id: "enabled", label: text("integrations", "col_enabled") || "Enabled", width: "80px" },
  ], [text]);

  return (
    <AccessGate capability={[Permissions.INTEGRATIONS_MANAGE]}>
      <PageShell
        title={text("integrations", "scan_fields_title")}
        variant="transparent"
        isLoading={loading}
        actions={
          <div className="flex items-center gap-2">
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
                  {
                    label: text("integrations", "back_to_integrations") || "Back to Integrations",
                    icon: ArrowLeft,
                    onClick: () => router.push("/admin/integrations"),
                  }
                ],
                unknownKeys.length > 0 ? [
                  {
                    label: (text("integrations", "cleanup_unknown") || "Remove unknown keys") + ` (${unknownKeys.length})`,
                    icon: TrashBin,
                    onClick: handleCleanupUnknown,
                    tone: "critical"
                  }
                ] : []
              ]}
            />
            <Button onClick={handleAddField}>
              <Icon data={Plus} size={16} />
              {text("integrations", "add_field")}
            </Button>
          </div>
        }
      >
        <div className="flex-1 min-h-0">
          <RegistryTable
            columns={columns}
            rows={rows}
            className="h-full border-0 rounded-none sm:border sm:rounded-lg"
            emptyState={
              <EmptyState
                title={text("integrations", "not_found_title")}
                description={text("integrations", "not_found_desc")}
                action={<Button onClick={handleAddField}>{text("integrations", "add_field")}</Button>}
              />
            }
          />
        </div>

        {/* Standard Editor Template */}
        <PageDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          title={isCreate ? text("integrations", "create_field_title") : (activeItem?.title || activeItem?.key || "Edit Field")}
          description={isCreate ? "Create a new scan field mapping" : `Edit configuration for ${activeItem?.key}`}
          onSave={handleSave}
          isSaving={saving}
          onDelete={!isCreate ? () => setConfirmDeleteOpen(true) : undefined}
          width="lg"
        >
          {activeItem && (
            <ScanFieldForm
              data={activeItem}
              sources={sources}
              isCreate={isCreate}
              onChange={(updates) => setActiveItem(prev => ({ ...prev, ...updates }))}
            />
          )}
        </PageDrawer>

        {/* Delete Confirmation */}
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
              <Button view="action" tone="critical" disabled={isDeleting} onClick={handleDelete}>
                {isDeleting ? text("common", "deleting") : text("common", "reset_delete")}
              </Button>
            </div>
          </MotionDialogContent>
        </MotionDialog>

      </PageShell>
    </AccessGate>
  );
}
