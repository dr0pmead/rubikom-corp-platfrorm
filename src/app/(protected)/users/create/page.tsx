"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { PageCreate } from "@/components/rplus-ui/crud/PageCreate";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { createUser, type CreateUserRequest } from "@/lib/users/api";
import { listOrgNodes, type OrgNodeListItem } from "@/lib/organization/api";
import { getMetaListItemsByKey, type MetaListItem } from "@/lib/meta/api";
import { FieldRow } from "@/components/rplus-ui/FieldRow";
import { useAuthStore } from "@/lib/auth/store";
import { isValidTenantId } from "@/lib/auth/tenant";

export default function UserCreatePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Core Fields State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [iin, setIin] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [hireDate, setHireDate] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  // Organization Structure State (cascading)
  const [organizationId, setOrganizationId] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [positionId, setPositionId] = useState("");

  // Data
  const [orgNodes, setOrgNodes] = useState<OrgNodeListItem[]>([]);
  const [positions, setPositions] = useState<MetaListItem[]>([]);
  const [positionsLoading, setPositionsLoading] = useState(false);

  const loaded = useAuthStore((s) => s.loaded);
  const tenantId = useAuthStore((s) => s.tenantId);

  // Load org nodes on mount
  useEffect(() => {
    if (!loaded || !isValidTenantId(tenantId)) return;
    listOrgNodes({ tenantId }).then(setOrgNodes).catch(console.error);
  }, [loaded, tenantId]);

  // Get the target node ID for assignment (deepest selected)
  const targetNodeId = departmentId || divisionId || organizationId;

  // Load positions filtered by selected org node
  useEffect(() => {
    if (!targetNodeId) {
      setPositions([]);
      setPositionId("");
      return;
    }

    setPositionsLoading(true);
    getMetaListItemsByKey("positions", targetNodeId)
      .then((items) => setPositions(items.filter(p => p.isActive)))
      .catch(console.error)
      .finally(() => setPositionsLoading(false));
  }, [targetNodeId]);

  // Filtered Options for cascading selects
  const orgNodeMap = useMemo(() => new Map(orgNodes.map(n => [n.id, n])), [orgNodes]);

  // Organizations (type=ORGANIZATION)
  const organizationOptions = useMemo(() => {
    return orgNodes
      .filter(n => n.type.toLowerCase() === "organization")
      .map(n => ({ value: n.id, label: n.name }));
  }, [orgNodes]);

  // Divisions filtered by selected organization
  const divisionOptions = useMemo(() => {
    if (!organizationId) return [];
    return orgNodes
      .filter(n => n.type.toLowerCase() === "division" && n.parentId === organizationId)
      .map(n => ({ value: n.id, label: n.name }));
  }, [orgNodes, organizationId]);

  // Departments filtered by selected division
  const departmentOptions = useMemo(() => {
    if (!divisionId) return [];
    return orgNodes
      .filter(n => n.type.toLowerCase() === "department" && n.parentId === divisionId)
      .map(n => ({ value: n.id, label: n.name }));
  }, [orgNodes, divisionId]);

  // Position options from Meta list (filtered by org node)
  const positionOptions = useMemo(() => {
    return positions.map(p => ({ value: p.id, label: p.title }));
  }, [positions]);

  // Clear child selections when parent changes
  useEffect(() => {
    setDivisionId("");
    setDepartmentId("");
    setPositionId("");
  }, [organizationId]);

  useEffect(() => {
    setDepartmentId("");
    setPositionId("");
  }, [divisionId]);

  useEffect(() => {
    setPositionId("");
  }, [departmentId]);

  // Name formatting helper
  const formatName = (value: string) => {
    return value
      .replace(/[^a-zA-Zа-яА-ЯёЁәіңғүұқөһӘІҢҒҮҰҚӨҺ\s-]/g, "")
      .replace(/^\s+/, "")
      .replace(/^-+/, "")
      .replace(/\s{2,}/g, " ")
      .replace(/-{2,}/g, "-");
  };

  // Phone formatting helper
  const formatPhone = (value: string) => {
    let digits = value.replace(/\D/g, "");
    if (digits.startsWith("8")) digits = "7" + digits.slice(1);
    if (!digits.startsWith("7") && digits.length > 0) digits = "7" + digits;
    digits = digits.slice(0, 11);

    let formatted = "";
    if (digits.length > 0) formatted = "+" + digits.slice(0, 1);
    if (digits.length > 1) formatted += " (" + digits.slice(1, 4);
    if (digits.length > 4) formatted += ") " + digits.slice(4, 7);
    if (digits.length > 7) formatted += "-" + digits.slice(7, 9);
    if (digits.length > 9) formatted += "-" + digits.slice(9, 11);

    return formatted;
  };

  // Get selected position title for payload
  const selectedPosition = positions.find(p => p.id === positionId);

  async function handleSubmit() {
    const errors: string[] = [];

    if (!firstName.trim()) errors.push("Имя");
    if (!lastName.trim()) errors.push("Фамилия");
    if (!email.trim()) errors.push("Email");
    if (!phone.trim()) errors.push("Телефон");
    if (!password) errors.push("Пароль");
    if (!iin.trim()) errors.push("ИИН");
    if (!birthDate) errors.push("Дата рождения");
    if (!hireDate) errors.push("Дата приема");

    if (errors.length > 0) {
      toast.error(`Заполните обязательные поля: ${errors.join(", ")}`);
      return;
    }

    if (!/^\d{12}$/.test(iin.replace(/\s/g, ""))) {
      toast.error("ИИН должен содержать 12 цифр");
      return;
    }

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 11) {
      toast.error("Введите корректный номер телефона");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Введите корректный email");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateUserRequest = {
        login: email,
        email,
        phone: cleanPhone.startsWith("7") ? "+" + cleanPhone : cleanPhone,
        password,
        firstName,
        lastName,
        middleName,
        iin,
        birthDate: birthDate || undefined,
        hireDate: hireDate || undefined,
        organizationNodeId: organizationId || undefined,
        divisionNodeId: divisionId || undefined,
        departmentNodeId: departmentId || undefined,
        positionNodeId: positionId || undefined,
        organizationRole: targetNodeId ? "EMPLOYEE" : undefined,
      };

      await createUser(payload);
      toast.success("Сотрудник успешно создан");
      router.push("/users");
    } catch (e: any) {
      toast.error(e?.message ?? "Не удалось создать сотрудника");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageCreate
      title="Новый сотрудник"
      backUrl="/users"
      breadcrumbs={[
        { text: "Пользователи", action: () => router.push("/users") },
        { text: "Новый сотрудник", current: true },
      ]}
      onSave={handleSubmit}
      isSaving={isSubmitting}
      tabs={[{ value: "general", label: "Основная информация" }]}
      activeTab="general"
    >
      <div className="p-6 max-w-4xl w-full">
        {/* Identity Section */}
        <div className="space-y-1">
          <FieldRow label="Фамилия" required>
            <Input value={lastName} onUpdate={(v) => setLastName(formatName(v))} placeholder="Фамилия" />
          </FieldRow>

          <FieldRow label="Имя" required>
            <Input value={firstName} onUpdate={(v) => setFirstName(formatName(v))} placeholder="Имя" />
          </FieldRow>

          <FieldRow label="Отчество">
            <Input value={middleName} onUpdate={(v) => setMiddleName(formatName(v))} placeholder="Отчество" />
          </FieldRow>

          <FieldRow label="ИИН" required>
            <Input
              value={iin}
              onUpdate={(v) => setIin(v.replace(/\D/g, "").slice(0, 12))}
              placeholder="123456789012"
            />
          </FieldRow>

          <FieldRow label="Дата рождения" required>
            <input type="date" className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </FieldRow>

          <FieldRow label="Дата приема" required>
            <input type="date" className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm" value={hireDate} onChange={(e) => setHireDate(e.target.value)} />
          </FieldRow>
        </div>

        {/* Account Section */}
        <div className="mt-8 pt-8 border-t border-border/40 space-y-1">
          <div className="mb-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Учетные данные</div>

          <FieldRow label="Email (логин)" required>
            <Input value={email} onUpdate={setEmail} placeholder="email@example.com" />
          </FieldRow>

          <FieldRow label="Телефон" required>
            <Input
              value={phone}
              onUpdate={(v) => setPhone(formatPhone(v))}
              placeholder="+7 (___) ___-__-__"
            />
          </FieldRow>

          <FieldRow label="Пароль" required>
            <Input type="password" value={password} onUpdate={setPassword} placeholder="******" />
          </FieldRow>
        </div>

        {/* Organization Section - Cascading Selects */}
        <div className="mt-8 pt-8 border-t border-border/40 space-y-1">
          <div className="mb-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Организационная структура</div>

          <FieldRow label="Организация">
            <Select
              value={organizationId}
              onChange={setOrganizationId}
              options={organizationOptions}
              placeholder="Выберите организацию"
            />
          </FieldRow>

          {organizationId && divisionOptions.length > 0 && (
            <FieldRow label="Подразделение">
              <Select
                value={divisionId}
                onChange={setDivisionId}
                options={divisionOptions}
                placeholder="Выберите подразделение"
              />
            </FieldRow>
          )}

          {divisionId && departmentOptions.length > 0 && (
            <FieldRow label="Отдел">
              <Select
                value={departmentId}
                onChange={setDepartmentId}
                options={departmentOptions}
                placeholder="Выберите отдел"
              />
            </FieldRow>
          )}

          {targetNodeId && (
            <FieldRow label="Должность">
              <Select
                value={positionId}
                onChange={setPositionId}
                options={positionOptions}
                placeholder={positionsLoading ? "Загрузка..." : "Выберите должность"}
                disabled={positionsLoading}
              />
            </FieldRow>
          )}
        </div>
      </div>
    </PageCreate>
  );
}
