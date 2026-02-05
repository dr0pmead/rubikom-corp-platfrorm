"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageEdit } from "@/components/rplus-ui/crud/PageEdit";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { getUser, updateUser, terminateUser } from "@/lib/users/api";
import {
  getHrProfile,
  getHrUserCustomFields,
  upsertHrProfile,
  upsertHrUserCustomFields,
  type HrCustomFieldDefinition,
} from "@/lib/hr/api";
import { CustomFieldInput } from "@/components/fields/CustomFieldInput";
import { FieldRow } from "@/components/rplus-ui/FieldRow";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { Button } from "@/components/rplus-ui/Button";
import { listOrgNodes, type OrgNodeListItem } from "@/lib/organization/api";
import { getMetaListItemsByKey, type MetaListItem } from "@/lib/meta/api";
import { getLoyaltyProfile, type LoyaltyProfileResponse } from "@/lib/loyalty/api";
import { parseHrFieldOptions } from "@/lib/hr/fieldOptions";
import type { UpsertHrProfileRequest } from "@/lib/hr/api/types";
import type { UpdateUserRequest } from "@/lib/users/api/types";
import type { UserListItem } from "../components/UsersTable/types";
import { useAuthStore } from "@/lib/auth/store";
import { cn } from "@/lib/utils";
import { PageTabs } from "@/components/rplus-ui/PageTabs";
import { TabContent } from "@/components/rplus-ui/TabContent";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";
import { Icon } from "@gravity-ui/uikit";
import { Gear, PersonXmark } from "@gravity-ui/icons";

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params?.id ?? "");

  const [user, setUser] = useState<UserListItem | null>(null);
  const [loading, setLoading] = useState(true);

  // HR Data
  const [customFieldDefs, setCustomFieldDefs] = useState<HrCustomFieldDefinition[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, unknown>>({});

  // Org Data
  const [orgNodes, setOrgNodes] = useState<OrgNodeListItem[]>([]);
  const [positions, setPositions] = useState<MetaListItem[]>([]);
  const [loyaltyProfile, setLoyaltyProfile] = useState<LoyaltyProfileResponse | null>(null);
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Form State (initially populated from user/profile)
  const [formData, setFormData] = useState<Record<string, any>>({});

  // Tab State
  const [activeTab, setActiveTab] = useState("general");

  function getNestedValue(obj: unknown, path?: string) {
    if (!obj || !path) return undefined;
    return path.split(".").reduce((acc: any, key) => (acc == null ? undefined : acc[key]), obj as any);
  }

  function setNestedValue(target: Record<string, any>, path: string, value: unknown) {
    const parts = path.split(".").filter(Boolean);
    if (parts.length === 0) return;
    let cursor: Record<string, any> = target;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const key = parts[i];
      cursor[key] ??= {};
      cursor = cursor[key];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function isHrProfileTarget(target?: string | null) {
    if (!target) return false;
    const normalized = target.toLowerCase();
    return normalized === "hr.profile" || normalized === "profile" || normalized === "hrprofile";
  }

  function isUserAccountTarget(target?: string | null) {
    if (!target) return false;
    const normalized = target.toLowerCase();
    return normalized === "users.account" || normalized === "users.create" || normalized === "users.update" || normalized === "users";
  }

  const reload = async () => {
    setLoading(true);
    try {
      // 1. Fetch User First (Critical)
      const userData = await getUser(id);
      setUser(userData);

      // Update form data immediately with user data
      const mergedData: Record<string, any> = { ...userData };

      // 2. Fetch Contextual Data (using user's tenant if needed)
      // If we are a superadmin (no tenant), we use the user's tenant for org nodes
      const targetTenantId = userData.tenantId;

      const [orgListRes, profileRes, fieldsRes, positionsRes] = await Promise.allSettled([
        listOrgNodes({ tenantId: targetTenantId }),
        getHrProfile(id),
        getHrUserCustomFields(id),
        getMetaListItemsByKey("positions"),
      ]);

      // Process Org Nodes
      if (orgListRes.status === "fulfilled") {
        setOrgNodes(orgListRes.value);
      } else {
        console.warn("Failed to list org nodes", orgListRes.reason);
      }

      // Process Positions
      if (positionsRes.status === "fulfilled") {
        setPositions(positionsRes.value.filter(p => p.isActive));
      }

      // Process HR Profile & Custom Fields
      const definitions = fieldsRes.status === "fulfilled" ? (fieldsRes.value.definitions || []) : [];
      setCustomFieldDefs(definitions);

      const fieldValues = fieldsRes.status === "fulfilled" ? (fieldsRes.value.values || {}) : {};

      // Parse Custom Fields
      const parsed: Record<string, unknown> = {};
      Object.entries(fieldValues).forEach(([key, raw]) => {
        if (typeof raw !== "string") {
          parsed[key] = raw;
          return;
        }
        try {
          parsed[key] = JSON.parse(raw);
        } catch {
          parsed[key] = raw;
        }
      });


      if (profileRes.status === "fulfilled" && profileRes.value?.status === "ok") {
        const profileData = profileRes.value.profile;

        Object.assign(mergedData, profileData);
        mergedData.orgUnitNodeId = mergedData.orgUnitNodeId || mergedData.departmentNodeId || mergedData.positionNodeId || mergedData.divisionNodeId || mergedData.organizationNodeId;

        // Map custom fields based on bindings
        for (const def of definitions) {
          const options = parseHrFieldOptions(def.optionsJson);
          const binding = options.systemBinding;
          if (!binding || !binding.target) continue;
          if (isHrProfileTarget(binding.target)) {
            const value = getNestedValue(profileData, binding.path || "");
            if (value !== undefined) parsed[def.key] = value;
          }
          if (isUserAccountTarget(binding.target)) {
            const value = getNestedValue(userData, binding.path || "");
            if (value !== undefined) parsed[def.key] = value;
          }
        }
      } else {
        console.warn("Failed to load HR profile", profileRes.status === "rejected" ? profileRes.reason : profileRes.value);
      }

      // Update form state
      setFormData(mergedData);
      setCustomFieldValues(parsed);

    } catch (e) {
      console.error("Failed to load user critical data", e);
      toast.error("Ошибка при загрузке данных пользователя. Возможно, он был удален.");
    } finally {
      setLoading(false);
    }
  };

  const loaded = useAuthStore((s) => s.loaded);
  const permissions = useAuthStore((s) => s.permissions);
  const canDelete = permissions.includes("*") || permissions.includes(Permissions.USERS_DELETE);

  useEffect(() => {
    if (loaded) {
      void reload();
    }
  }, [id, loaded]);

  // Load loyalty profile when tab is active
  useEffect(() => {
    if (activeTab === "loyalty" && id && !loyaltyProfile && !loyaltyLoading) {
      setLoyaltyLoading(true);
      getLoyaltyProfile(id)
        .then(setLoyaltyProfile)
        .catch(console.error)
        .finally(() => setLoyaltyLoading(false));
    }
  }, [activeTab, id, loyaltyProfile, loyaltyLoading]);

  // Options Logic
  const orgNodeMap = useMemo(() => new Map(orgNodes.map(n => [n.id, n])), [orgNodes]);

  const buildPathLabel = (node: OrgNodeListItem) => {
    const parts: string[] = [];
    let cursor: OrgNodeListItem | undefined = node;
    while (cursor) {
      parts.unshift(cursor.name);
      cursor = cursor.parentId ? orgNodeMap.get(cursor.parentId) : undefined;
    }
    return parts.join(" / ");
  };

  // Cascading options for organization structure
  const organizationOptions = useMemo(() => {
    return orgNodes
      .filter(n => n.type.toLowerCase() === "organization")
      .map(n => ({ value: n.id, label: n.name }));
  }, [orgNodes]);

  const divisionOptions = useMemo(() => {
    if (!formData.organizationNodeId) return [];
    return orgNodes
      .filter(n => n.type.toLowerCase() === "division" && n.parentId === formData.organizationNodeId)
      .map(n => ({ value: n.id, label: n.name }));
  }, [orgNodes, formData.organizationNodeId]);

  const departmentOptions = useMemo(() => {
    if (!formData.divisionNodeId) return [];
    return orgNodes
      .filter(n => n.type.toLowerCase() === "department" && n.parentId === formData.divisionNodeId)
      .map(n => ({ value: n.id, label: n.name }));
  }, [orgNodes, formData.divisionNodeId]);

  const positionOptions = useMemo(() => {
    return positions.map(p => ({ value: p.code, label: p.title }));
  }, [positions]);

  const visibleCustomFields = useMemo(() => {
    // Exclude core fields managed explicitly
    const HR_CORE_KEYS = new Set([
      "firstName", "lastName", "middleName", "birthDate", "hireDate", "iin",
      "organization", "division", "department", "position", "team"
    ]);
    return customFieldDefs.filter(d => !HR_CORE_KEYS.has(d.key)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [customFieldDefs]);


  // Group Custom Fields by Tab
  const customFieldsByTab = useMemo(() => {
    const grouped: Record<string, HrCustomFieldDefinition[]> = {
      General: [],
      HR: [],
      Family: [],
      Documents: [],
      Other: []
    };

    visibleCustomFields.forEach(field => {
      const group = field.group || "Other";
      if (["General", "HR", "Family", "Documents"].includes(group)) {
        grouped[group].push(field);
      } else {
        grouped.Other.push(field);
      }
    });
    return grouped;
  }, [visibleCustomFields]);

  const renderCustomFields = (tabName: string, showHeader = true) => {
    const fields = customFieldsByTab[tabName] || [];
    if (fields.length === 0) return null;

    const content = (
      <div className="space-y-1">
        {fields.map(field => (
          <FieldRow key={field.key} label={field.label} required={field.required}>
            <CustomFieldInput
              userId={id}
              field={field}
              value={customFieldValues[field.key]}
              allValues={customFieldValues}
              canEdit={true}
              uploading={false}
              onChange={(v) => setCustomFieldValues(prev => ({ ...prev, [field.key]: v }))}
              onUpload={() => { }}
              onDownload={() => { }}
            />
          </FieldRow>
        ))}
      </div>
    );

    if (!showHeader) {
      return content;
    }

    return (
      <div className="mt-6 pt-6 border-t border-border/40 space-y-4">
        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Дополнительные поля ({tabName})</div>
        {content}
      </div>
    );
  };

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    try {
      const profilePatch: UpsertHrProfileRequest = {};
      const userPatch: UpdateUserRequest = {};
      const customItems: { fieldKey: string; value: unknown }[] = [];

      // FIO moved to HR Profile (not User anymore)
      if (formData.firstName !== user.firstName) profilePatch.firstName = formData.firstName;
      if (formData.lastName !== user.lastName) profilePatch.lastName = formData.lastName;
      if (formData.middleName !== user.middleName) profilePatch.middleName = formData.middleName;

      // User Patch (authentication/account data only)
      if (formData.login && formData.login !== user.login) userPatch.login = formData.login;
      if (formData.email !== user.email) userPatch.email = formData.email;
      if (formData.phone !== user.phone) userPatch.phone = formData.phone;

      // Profile/Custom Patch
      for (const def of customFieldDefs) {
        const val = customFieldValues[def.key];
        if (val === undefined) continue;

        const options = parseHrFieldOptions(def.optionsJson);
        const binding = options.systemBinding;

        if (binding?.path && isHrProfileTarget(binding.target)) {
          setNestedValue(profilePatch as Record<string, any>, binding.path, val);
        } else if (binding?.path && isUserAccountTarget(binding.target)) {
          setNestedValue(userPatch as Record<string, any>, binding.path, val);
        } else {
          customItems.push({ fieldKey: def.key, value: val });
        }
      }

      // Handle explicit Core HR fields if they are not custom fields but standard inputs
      if (formData.iin) profilePatch.iin = formData.iin;
      if (formData.birthDate) profilePatch.birthDate = formData.birthDate;
      if (formData.hireDate) profilePatch.hireDate = formData.hireDate;
      const orgUnitId = formData.orgUnitNodeId || formData.organizationNodeId;
      if (orgUnitId) profilePatch.organizationNodeId = orgUnitId;
      if (formData.familyMembers) profilePatch.familyMembers = formData.familyMembers;
      if (formData.documents) profilePatch.documents = formData.documents;


      if (Object.keys(userPatch).length > 0) {
        await updateUser(user.userId, userPatch);
      }

      if (Object.keys(profilePatch).length > 0) {
        const profileRes = await upsertHrProfile(user.userId, profilePatch);
        if (!profileRes.ok) {
          toast.error(profileRes.error);
          return; // Stop on error
        }
      }

      if (customItems.length > 0) {
        const res = await upsertHrUserCustomFields(user.userId, customItems);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
      }

      toast.success("Данные сотрудника успешно обновлены");
      await reload();
    } finally {
      setSaving(false);
    }
  }

  async function handleTerminate() {
    if (!user) return;
    const confirmed = window.confirm(`Вы уверены, что хотите уволить сотрудника ${user.lastName} ${user.firstName}? Аккаунт будет заблокирован, все сессии отозваны.`);
    if (!confirmed) return;

    setDeleting(true);
    try {
      await terminateUser(user.userId, "Уволен");
      toast.success("Сотрудник успешно уволен");
      router.push("/users");
    } catch (e: any) {
      toast.error(e?.message ?? "Не удалось уволить сотрудника");
    } finally {
      setDeleting(false);
    }
  }

  // Tab Definitions
  const tabs = useMemo(() => {
    const items = [
      {
        id: "general",
        label: "Основные",
        content: (
          <TabContent>
            <div className="space-y-1">
              <FieldRow label="Фамилия" required>
                <Input value={formData.lastName || ""} onUpdate={(v) => setFormData(p => ({ ...p, lastName: v }))} />
              </FieldRow>
              <FieldRow label="Имя" required>
                <Input value={formData.firstName || ""} onUpdate={(v) => setFormData(p => ({ ...p, firstName: v }))} />
              </FieldRow>
              <FieldRow label="Отчество">
                <Input value={formData.middleName || ""} onUpdate={(v) => setFormData(p => ({ ...p, middleName: v }))} />
              </FieldRow>
            </div>

            <div className="mt-6 pt-6 border-t border-border/40 space-y-1">
              <div className="mb-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Учетные данные</div>
              <FieldRow label="Логин" required>
                <Input value={formData.login || ""} onUpdate={(v) => setFormData(p => ({ ...p, login: v }))} />
              </FieldRow>
              <FieldRow label="Email" required>
                <Input value={formData.email || ""} onUpdate={(v) => setFormData(p => ({ ...p, email: v }))} />
              </FieldRow>
              <FieldRow label="Телефон">
                <Input value={formData.phone || ""} onUpdate={(v) => setFormData(p => ({ ...p, phone: v }))} />
              </FieldRow>
            </div>

            {renderCustomFields("General")}
          </TabContent>
        )
      },
      {
        id: "hr",
        label: "HR Кадры",
        content: (
          <TabContent>
            <div className="space-y-1">
              <FieldRow label="ИИН">
                <Input value={formData.iin || ""} onUpdate={(v) => setFormData(p => ({ ...p, iin: v }))} />
              </FieldRow>
              <FieldRow label="Дата рождения">
                <Input type="date" value={formData.birthDate?.split("T")[0]} onUpdate={(v) => setFormData(p => ({ ...p, birthDate: v }))} />
              </FieldRow>
              <FieldRow label="Дата приема">
                <Input type="date" value={formData.hireDate?.split("T")[0]} onUpdate={(v) => setFormData(p => ({ ...p, hireDate: v }))} />
              </FieldRow>
            </div>

            <div className="mt-6 pt-6 border-t border-border/40 space-y-1">
              <div className="mb-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Организационная структура</div>
              <FieldRow label="Организация">
                <Select
                  value={formData.organizationNodeId || ""}
                  onChange={(v) => setFormData(p => ({
                    ...p,
                    organizationNodeId: v || undefined,
                    divisionNodeId: undefined,
                    departmentNodeId: undefined
                  }))}
                  options={organizationOptions}
                  placeholder="Выберите организацию"
                />
              </FieldRow>
              {formData.organizationNodeId && divisionOptions.length > 0 && (
                <FieldRow label="Подразделение">
                  <Select
                    value={formData.divisionNodeId || ""}
                    onChange={(v) => setFormData(p => ({
                      ...p,
                      divisionNodeId: v || undefined,
                      departmentNodeId: undefined
                    }))}
                    options={divisionOptions}
                    placeholder="Выберите подразделение"
                  />
                </FieldRow>
              )}
              {formData.divisionNodeId && departmentOptions.length > 0 && (
                <FieldRow label="Отдел">
                  <Select
                    value={formData.departmentNodeId || ""}
                    onChange={(v) => setFormData(p => ({ ...p, departmentNodeId: v || undefined }))}
                    options={departmentOptions}
                    placeholder="Выберите отдел"
                  />
                </FieldRow>
              )}
              <FieldRow label="Должность">
                <Select
                  value={formData.positionCode || ""}
                  onChange={(v) => setFormData(p => ({ ...p, positionCode: v || undefined }))}
                  options={positionOptions}
                  placeholder="Выберите должность"
                />
              </FieldRow>
            </div>
            {renderCustomFields("HR")}
          </TabContent>
        )
      },
      {
        id: "family",
        label: "Семья",
        content: (
          <TabContent centerWhenEmpty isEmpty={!customFieldsByTab.Family?.length}>
            {renderCustomFields("Family", false)}
            {!customFieldsByTab.Family?.length && (
              <EmptyState title="Нет полей" description="В этом разделе пока нет настроенных полей." />
            )}
          </TabContent>
        )
      },
      {
        id: "documents",
        label: "Документы",
        content: (
          <TabContent centerWhenEmpty isEmpty={!customFieldsByTab.Documents?.length}>
            {renderCustomFields("Documents", false)}
            {!customFieldsByTab.Documents?.length && (
              <EmptyState title="Нет полей" description="В этом разделе пока нет настроенных полей." />
            )}
          </TabContent>
        )
      },
      {
        id: "loyalty",
        label: "Лояльность",
        content: (
          <TabContent centerWhenEmpty isEmpty={!loyaltyLoading && !loyaltyProfile}>
            {loyaltyLoading && (
              <div className="text-sm text-muted-foreground">Загрузка...</div>
            )}
            {!loyaltyLoading && !loyaltyProfile && (
              <EmptyState title="Нет данных" description="Профиль лояльности не найден для этого пользователя." />
            )}
            {!loyaltyLoading && loyaltyProfile && (
              <div className="space-y-1">
                <FieldRow label="Уровень">
                  <Input value={loyaltyProfile.level || "—"} disabled />
                </FieldRow>
                <FieldRow label="Теги">
                  <Input value={loyaltyProfile.tags?.length ? loyaltyProfile.tags.join(", ") : "—"} disabled />
                </FieldRow>
                <FieldRow label="Скидка">
                  <Input value={`${loyaltyProfile.discount ?? 0}%`} disabled />
                </FieldRow>
                <FieldRow label="Мотивационная скидка">
                  <Input value={`${loyaltyProfile.motivationDiscount ?? 0}%`} disabled />
                </FieldRow>
                <FieldRow label="Итого скидка">
                  <Input value={`${loyaltyProfile.totalDiscount ?? 0}%`} disabled />
                </FieldRow>
              </div>
            )}
          </TabContent>
        )
      }
    ];


    if (customFieldsByTab.Other.length > 0) {
      // "Other" fields are explicitly requested to be removed or not shown as a separate tab if unwanted.
      // But purely following "Ubery prochee" (Remove Other).
      // If there are orphaned fields, they simply won't be shown, or I should map them somewhere else?
      // User said "Ubery prochee", so I will strictly remove the tab creation.
    }

    return items;
  }, [formData, organizationOptions, divisionOptions, departmentOptions, positionOptions, customFieldsByTab, renderCustomFields]);

  // Create skeleton tabs for loading state
  const loadingTabs = useMemo(() => [
    {
      id: "general",
      label: "Основные",
      content: <TabContent loading skeletonFieldCount={5} skeletonWithSeparator />
    },
    {
      id: "hr",
      label: "HR Кадры",
      content: <TabContent loading skeletonFieldCount={5} />
    },
    {
      id: "family",
      label: "Семья",
      content: <TabContent loading skeletonFieldCount={3} />
    },
    {
      id: "documents",
      label: "Документы",
      content: <TabContent loading skeletonFieldCount={3} />
    },
    {
      id: "loyalty",
      label: "Лояльность",
      content: <TabContent className="mx-auto"><EmptyState title="Скоро" description="Интеграция с модулем лояльности в разработке." /></TabContent>
    }
  ], []);

  if (loading) {
    return (
      <PageEdit
        title="Редактирование профиля"
        backUrl="/users"
        breadcrumbs={[
          { text: "Пользователи", action: () => router.push("/users") },
          { text: "Профиль", current: true },
        ]}
        onSave={() => { }}
        isSaving={false}
      >
        <PageTabs
          tabs={loadingTabs}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </PageEdit>
    );
  }

  if (!user) {
    return (
      <PageEdit
        title="Редактирование профиля"
        backUrl="/users"
        breadcrumbs={[
          { text: "Пользователи", action: () => router.push("/users") },
          { text: "Профиль", current: true },
        ]}
        onSave={() => { }}
        isSaving={false}
      >
        <div className="p-6">
          <EmptyState title="Нет доступа" description="Пользователь не найден или удален." />
        </div>
      </PageEdit>
    );
  }

  return (
    <AccessGate capability={Permissions.HR_PROFILE_VIEW}>
      <PageEdit
        title="Редактирование профиля"
        backUrl="/users"
        breadcrumbs={[
          { text: "Пользователи", action: () => router.push("/users") },
          { text: "Профиль", current: true },
        ]}
        onSave={handleSave}
        isSaving={saving}
        actions={
          canDelete ? (
            <ActionMenu
              align="end"
              side="bottom"
              trigger={
                <Button view="flat" size="l" className="h-[40px] w-[40px] p-0 flex items-center justify-center text-muted-foreground hover:text-foreground" title="Меню">
                  <Icon data={Gear} size={18} />
                </Button>
              }
              items={[
                [
                  {
                    label: "Уволить",
                    icon: PersonXmark,
                    onClick: handleTerminate,
                    destructive: true,
                    disabled: deleting,
                  },
                ],
              ]}
            />
          ) : undefined
        }
      >
        <PageTabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </PageEdit>
    </AccessGate>
  );
}

