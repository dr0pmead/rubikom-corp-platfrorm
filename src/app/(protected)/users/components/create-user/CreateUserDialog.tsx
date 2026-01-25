"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import React, { useEffect, useMemo, useState } from "react";
import { Button, Select, TextInput } from "@gravity-ui/uikit";
import { Check, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MotionDialog, MotionDialogContent, MotionDialogHeader, MotionDialogTitle } from "@/components/ui/motion-dialog";
import { createUser, getAllRoles, type CreateUserRequest, type RoleItem } from "@/lib/users/api";
import type { UserListItem } from "../UsersTable/types";

type CreateTab = "account" | "hr" | "org";

function isIsoDate(value: string): boolean {
  const v = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const dt = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(dt.getTime());
}

function generatePassword12(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^&*()-_=+[]{}:,.?";

  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];

  const out: string[] = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  const all = upper + lower + digits + symbols;
  while (out.length < 12) out.push(pick(all));

  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }

  return out.join("");
}

function validatePassword(password: string) {
  const v = password;
  return {
    minLen: v.length >= 12,
    upper: /[A-Z]/.test(v),
    lower: /[a-z]/.test(v),
    digit: /[0-9]/.test(v),
    symbol: /[^a-zA-Z0-9]/.test(v),
  };
}

function ruleRow(ok: boolean, text: string) {
  return (
    <div className={`flex items-center gap-2 text-[12px] ${ok ? "text-emerald-500" : "text-rose-500"}`}>
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
          ok ? "border-emerald-500/50 bg-emerald-500/10" : "border-rose-500/50 bg-rose-500/10"
        }`}
      >
        {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      </span>
      <span className="leading-4">{text}</span>
    </div>
  );
}

function isValidLogin(value: string): boolean {
  const v = value.trim();
  if (v.length < 3 || v.length > 64) return false;
  return /^[a-zA-Z0-9._-]+$/.test(v);
}

function isValidEmail(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export function CreateUserDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (user: UserListItem) => void;
}) {
  const [tab, setTab] = useState<CreateTab>("account");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Account
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [login, setLogin] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");
  const [roleCode, setRoleCode] = useState<string[]>([]);

  // HR (mandatory for staff)
  const [iin, setIin] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [hireDate, setHireDate] = useState("");

  // Organization (optional)
  const [organizationNodeId, setOrganizationNodeId] = useState("");
  const [positionTitle, setPositionTitle] = useState("");
  const [organizationRole, setOrganizationRole] = useState<string[]>(["EMPLOYEE"]);

  const [roles, setRoles] = useState<RoleItem[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);

  const reset = React.useCallback(() => {
    setTab("account");
    setIsSubmitting(false);

    setLastName("");
    setFirstName("");
    setMiddleName("");
    setLogin("");
    setEmail("");
    setPhone("");
    setPassword("");
    setPasswordRepeat("");
    setRoleCode([]);

    setIin("");
    setBirthDate("");
    setHireDate("");

    setOrganizationNodeId("");
    setPositionTitle("");
    setOrganizationRole(["EMPLOYEE"]);

    setRoles(null);
    setRolesError(null);
  }, []);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    getAllRoles()
      .then((r) => {
        if (cancelled) return;
        setRoles(r);
      })
      .catch(() => {
        if (cancelled) return;
        setRoles([]);
        setRolesError("Не удалось загрузить роли (возможно, нет прав или сервис Access недоступен).");
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const pwd = useMemo(() => validatePassword(password), [password]);
  const passwordOk = pwd.minLen && pwd.upper && pwd.lower && pwd.digit && pwd.symbol;
  const passwordsMatch = password.length > 0 && passwordRepeat.length > 0 && password === passwordRepeat;

  const lastNameOk = lastName.trim().length > 0;
  const firstNameOk = firstName.trim().length > 0;
  const loginOk = isValidLogin(login);
  const emailOk = isValidEmail(email);
  const phoneOk = phone.trim().length > 0;

  const iinOk = /^\d{12}$/.test(iin.trim());
  const birthOk = isIsoDate(birthDate);
  const hireOk = isIsoDate(hireDate);

  const requiredAccountOk = lastNameOk && firstNameOk && loginOk && emailOk && phoneOk && passwordOk && passwordsMatch;
  const requiredHrOk = iinOk && birthOk && hireOk;
  const canSubmit = requiredAccountOk && requiredHrOk && !isSubmitting;

  const roleOptions = useMemo(
    () =>
      (roles ?? []).map((r) => ({
        value: r.code,
        content: r.name ? `${r.name} (${r.code})` : r.code,
      })),
    [roles],
  );

  const submit = async () => {
    if (!canSubmit) {
      toast.error("Заполните обязательные поля и проверьте пароль/HR-данные.");
      return;
    }

    const request: CreateUserRequest = {
      login: login.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      middleName: middleName.trim() ? middleName.trim() : undefined,
      roleCode: roleCode[0] ? roleCode[0] : undefined,

      iin: iin.trim(),
      birthDate: birthDate.trim(),
      hireDate: hireDate.trim(),

      organizationNodeId: organizationNodeId.trim() ? organizationNodeId.trim() : undefined,
      positionTitle: positionTitle.trim() ? positionTitle.trim() : undefined,
      organizationRole: (organizationRole[0] as CreateUserRequest["organizationRole"]) || "EMPLOYEE",
    };

    setIsSubmitting(true);
    try {
      const res = await createUser(request);
      toast.success("Пользователь создан");

      const created: UserListItem = {
        userId: res.userId,
        firstName: request.firstName,
        lastName: request.lastName,
        middleName: request.middleName ?? null,
        status: "ACTIVE",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        login: request.login,
        email: request.email,
        isBlocked: false,
        isActive: true,
      };

      onCreated(created);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Не удалось создать пользователя";
      toast.error(msg);
      setIsSubmitting(false);
    }
  };

  return (
    <MotionDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <MotionDialogContent className="max-w-[860px] p-0 rounded-[24px] overflow-hidden">
        <div className="p-6 pb-4">
          <MotionDialogHeader>
            <MotionDialogTitle className="text-[20px]">Создание сотрудника</MotionDialogTitle>
            <DialogPrimitive.Description className="text-sm text-foreground/60">
              Для безопасности заполняем учётную запись и HR-профиль. HR обязателен — он используется для стажа, поздравлений и кадровых сценариев.
            </DialogPrimitive.Description>
          </MotionDialogHeader>
        </div>

        <div className="px-6 pb-6">
          <Tabs value={tab} onValueChange={(v) => setTab(v as CreateTab)}>
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="account">Учётная запись</TabsTrigger>
              <TabsTrigger value="hr">HR</TabsTrigger>
              <TabsTrigger value="org">Организация</TabsTrigger>
            </TabsList>

            <TabsContent value="account" className="mt-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <TextInput
                  value={lastName}
                  onUpdate={setLastName}
                  size="l"
                  placeholder="Фамилия *"
                  validationState={lastName.length === 0 ? undefined : lastNameOk ? "valid" : "invalid"}
                />
                <TextInput
                  value={firstName}
                  onUpdate={setFirstName}
                  size="l"
                  placeholder="Имя *"
                  validationState={firstName.length === 0 ? undefined : firstNameOk ? "valid" : "invalid"}
                />
                <TextInput value={middleName} onUpdate={setMiddleName} size="l" placeholder="Отчество" />

                <TextInput
                  value={login}
                  onUpdate={setLogin}
                  size="l"
                  placeholder="Логин *"
                  validationState={login.length === 0 ? undefined : loginOk ? "valid" : "invalid"}
                  errorMessage={
                    login.length === 0
                      ? undefined
                      : loginOk
                        ? undefined
                        : "Латиница, цифры, точка, дефис, подчёркивание. 3–64 символа."
                  }
                  className="md:col-span-2"
                />
                <TextInput
                  value={email}
                  onUpdate={setEmail}
                  size="l"
                  placeholder="Email *"
                  validationState={email.length === 0 ? undefined : emailOk ? "valid" : "invalid"}
                  errorMessage={email.length === 0 ? undefined : emailOk ? undefined : "Некорректный email"}
                />

                <TextInput value={phone} onUpdate={setPhone} size="l" placeholder="Телефон *" className="md:col-span-2" />

                <div className="space-y-2">
                  <TextInput
                    value={password}
                    onUpdate={setPassword}
                    size="l"
                    placeholder="Пароль *"
                    type="text"
                    validationState={password.length === 0 ? undefined : passwordOk ? "valid" : "invalid"}
                  />
                  <div className="flex items-center justify-between">
                    <Button
                      view="flat"
                      size="m"
                      onClick={() => {
                        const next = generatePassword12();
                        setPassword(next);
                        setPasswordRepeat(next);
                      }}
                      disabled={isSubmitting}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Сгенерировать пароль
                    </Button>
                    <div className="text-xs text-foreground/45">12 символов</div>
                  </div>
                </div>

                <TextInput
                  value={passwordRepeat}
                  onUpdate={setPasswordRepeat}
                  size="l"
                  placeholder="Повторите пароль *"
                  type="text"
                  validationState={passwordRepeat.length === 0 ? undefined : passwordsMatch ? "valid" : "invalid"}
                  errorMessage={passwordRepeat.length === 0 ? undefined : passwordsMatch ? undefined : "Пароли не совпадают"}
                />

                <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-2 -mt-1">
                  {ruleRow(pwd.minLen, "Не короче 12 символов")}
                  {ruleRow(pwd.upper, "Есть заглавная буква (A–Z)")}
                  {ruleRow(pwd.lower, "Есть строчная буква (a–z)")}
                  {ruleRow(pwd.digit, "Есть цифра (0–9)")}
                  {ruleRow(pwd.symbol, "Есть символ (например: !@#)")}
                </div>

                <div className="md:col-span-3 border-t border-border/60 pt-4 mt-1">
                  <div className="text-xs font-medium text-foreground/80 mb-2">Роль (опционально)</div>
                  <Select
                    value={roleCode}
                    onUpdate={setRoleCode}
                    size="l"
                    width="max"
                    placeholder="Не назначать"
                    disabled={roles === null || roleOptions.length === 0}
                    options={roleOptions}
                  />
                  <div className="text-xs text-foreground/50 mt-2">
                    {rolesError
                      ? rolesError
                      : "Базовую роль можно назначить сразу. Расширенные права — на странице доступа."}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="hr" className="mt-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <TextInput
                  value={iin}
                  onUpdate={setIin}
                  size="l"
                  placeholder="ИИН (12 цифр) *"
                  validationState={iin.length === 0 ? undefined : iinOk ? "valid" : "invalid"}
                  errorMessage={iin.length === 0 ? undefined : iinOk ? undefined : "ИИН должен содержать 12 цифр"}
                />
                <TextInput
                  value={birthDate}
                  onUpdate={setBirthDate}
                  size="l"
                  placeholder="Дата рождения (YYYY-MM-DD) *"
                  validationState={birthDate.length === 0 ? undefined : birthOk ? "valid" : "invalid"}
                  errorMessage={birthDate.length === 0 ? undefined : birthOk ? undefined : "Формат: YYYY-MM-DD"}
                />
                <TextInput
                  value={hireDate}
                  onUpdate={setHireDate}
                  size="l"
                  placeholder="Дата приёма (YYYY-MM-DD) *"
                  validationState={hireDate.length === 0 ? undefined : hireOk ? "valid" : "invalid"}
                  errorMessage={hireDate.length === 0 ? undefined : hireOk ? undefined : "Формат: YYYY-MM-DD"}
                />
                <div className="md:col-span-3 text-xs text-foreground/50">
                  Эти данные используются в Loyalty (стаж/дни рождения) и для кадровых процессов.
                </div>
              </div>
            </TabsContent>

            <TabsContent value="org" className="mt-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <TextInput
                  value={organizationNodeId}
                  onUpdate={setOrganizationNodeId}
                  size="l"
                  placeholder="ID узла (отдел/подразделение) — GUID"
                  className="md:col-span-2"
                />
                <Select
                  value={organizationRole}
                  onUpdate={setOrganizationRole}
                  size="l"
                  width="max"
                  options={[
                    { value: "EMPLOYEE", content: "Сотрудник" },
                    { value: "DEPUTY", content: "Заместитель" },
                    { value: "HEAD", content: "Руководитель" },
                  ]}
                />
                <TextInput
                  value={positionTitle}
                  onUpdate={setPositionTitle}
                  size="l"
                  placeholder="Должность (например: Менеджер склада)"
                  className="md:col-span-3"
                />
                <div className="md:col-span-3 text-xs text-foreground/50">
                  Организация опциональна: если не заполнить, сотрудник будет создан без привязки к структуре.
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <div className="px-6 py-4 border-t border-border/60 bg-card/40 flex items-center justify-end gap-3">
          <Button
            view="flat"
            size="l"
            onClick={() => {
              reset();
              onOpenChange(false);
            }}
            disabled={isSubmitting}
          >
            Отмена
          </Button>
          <Button view="action" size="l" disabled={!canSubmit} loading={isSubmitting} onClick={submit}>
            Создать
          </Button>
        </div>
      </MotionDialogContent>
    </MotionDialog>
  );
}

