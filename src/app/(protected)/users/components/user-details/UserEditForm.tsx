"use client";

import React, { useEffect, useState } from "react";
import { Button, TextInput } from "@gravity-ui/uikit";
import type { UserListItem } from "../UsersTable/types";
import { toast } from "@/lib/toast";
import { updateUser } from "@/lib/users/api";
import { LockCard } from "./LockCard";

const sanitizeLogin = (value: string) => value.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 64);
const sanitizePhone = (value: string) => value.replace(/[^0-9+()\-\s]/g, "").slice(0, 18);

interface UserEditFormProps {
    user: UserListItem;
    canManageUsers: boolean;
    isViewingSelf: boolean;
}

export function UserEditForm({ user, canManageUsers, isViewingSelf }: UserEditFormProps) {
    const [draft, setDraft] = useState({
        firstName: "",
        lastName: "",
        middleName: "",
        login: "",
        email: "",
        phone: "",
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        setDraft({
            firstName: user.firstName ?? "",
            lastName: user.lastName ?? "",
            middleName: user.middleName ?? "",
            login: user.login ?? "",
            email: user.email ?? "",
            phone: "", // Reset phone as it's optional and often not provided in the list
        });
    }, [user]);

    const handleSave = async () => {
        if (!canManageUsers) return;

        const firstName = draft.firstName.trim();
        const lastName = draft.lastName.trim();
        const login = draft.login.trim();
        const email = draft.email.trim();
        const phone = draft.phone.trim();

        if (!firstName || !lastName) {
            toast.error("Имя и фамилия обязательны");
            return;
        }
        if (!login || !email) {
            toast.error("Логин и email обязательны");
            return;
        }

        setIsSaving(true);
        try {
            await updateUser(user.userId, {
                firstName,
                lastName,
                middleName: draft.middleName.trim() ? draft.middleName.trim() : null,
                login,
                email,
                phone: phone || undefined,
            });
            toast.success("Данные пользователя обновлены");
        } catch (e: unknown) {
            toast.error(e instanceof Error ? e.message : "Не удалось обновить пользователя");
        } finally {
            setIsSaving(false);
        }
    };

    const labelClass = "text-[11px] font-semibold text-foreground/70 pl-0.5 flex items-center";
    const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

    if (!canManageUsers) {
        return (
            <div className="rounded-[16px] border border-border/50 bg-muted/20 px-6 py-8 shadow-sm">
                <LockCard title="Нет прав на редактирование">
                    Нужны права <code className="text-foreground/80">users.manage</code> (или ROOT <code className="text-foreground/80">*</code>) для изменения данных.
                </LockCard>
            </div>
        );
    }

    return (
        <div className="space-y-8 px-1">
            {/* Header Section (Inline) */}
            <div className="flex items-center justify-between pb-6 border-b border-border/40">
                <div>
                    <h3 className="text-lg font-bold tracking-tight text-foreground">Редактирование профиля</h3>
                    <p className="text-[13px] text-muted-foreground mt-1">
                        Обновите ФИО, логин и контактные данные.
                        {isViewingSelf && " Вы редактируете свой профиль."}
                    </p>
                </div>
                <Button
                    view="action"
                    size="l"
                    loading={isSaving}
                    onClick={handleSave}
                    className="px-6 font-bold"
                >
                    Сохранить изменения
                </Button>
            </div>

            <div className="grid grid-cols-1 gap-8 max-w-[800px]">
                {/* Person Data */}
                <section>
                    <div className={sectionTitleClass}>Персональные данные (Users)</div>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className={labelClass}>Фамилия <span className="text-destructive ml-0.5">*</span></label>
                            <TextInput
                                size="l"
                                view="normal"
                                value={draft.lastName}
                                onUpdate={(v) => setDraft((p) => ({ ...p, lastName: v }))}
                                placeholder="Фамилия"
                                controlProps={{ maxLength: 64 }}
                                className="w-full"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className={labelClass}>Имя <span className="text-destructive ml-0.5">*</span></label>
                            <TextInput
                                size="l"
                                view="normal"
                                value={draft.firstName}
                                onUpdate={(v) => setDraft((p) => ({ ...p, firstName: v }))}
                                placeholder="Имя"
                                controlProps={{ maxLength: 64 }}
                                className="w-full"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className={labelClass}>Отчество</label>
                            <TextInput
                                size="l"
                                view="normal"
                                value={draft.middleName}
                                onUpdate={(v) => setDraft((p) => ({ ...p, middleName: v }))}
                                placeholder="Отчество"
                                controlProps={{ maxLength: 64 }}
                                className="w-full"
                            />
                        </div>
                    </div>
                </section>

                {/* Auth Data */}
                <section>
                    <div className={sectionTitleClass}>Учетные данные (Auth)</div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className={labelClass}>Логин <span className="text-destructive ml-0.5">*</span></label>
                            <TextInput
                                size="l"
                                view="normal"
                                value={draft.login}
                                onUpdate={(v) => setDraft((p) => ({ ...p, login: sanitizeLogin(v) }))}
                                placeholder="Логин"
                                controlProps={{ maxLength: 64 }}
                                className="font-mono"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className={labelClass}>Email <span className="text-destructive ml-0.5">*</span></label>
                            <TextInput
                                size="l"
                                view="normal"
                                value={draft.email}
                                onUpdate={(v) => setDraft((p) => ({ ...p, email: v }))}
                                placeholder="example@mail.com"
                                type="email"
                                controlProps={{ maxLength: 128 }}
                                className="font-mono"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className={labelClass}>Телефон</label>
                            <TextInput
                                size="l"
                                view="normal"
                                value={draft.phone}
                                onUpdate={(v) => setDraft((p) => ({ ...p, phone: sanitizePhone(v) }))}
                                placeholder="+7 (___) ___ - __ - __"
                                type="tel"
                                controlProps={{ inputMode: "tel", pattern: "[0-9+()\\-\\s]*", maxLength: 18 }}
                                className="font-mono"
                            />
                        </div>
                    </div>
                    <p className="mt-2 text-[12px] text-muted-foreground/60 ml-0.5">
                        * Телефон можно оставить пустым, если привязка по номеру не требуется.
                    </p>
                </section>
            </div>
        </div>
    );
}
