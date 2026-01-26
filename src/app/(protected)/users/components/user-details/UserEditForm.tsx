"use client";

import React, { useEffect, useState } from "react";
import { Button, TextInput } from "@gravity-ui/uikit";
import type { UserListItem } from "../UsersTable/types";
import { toast } from "sonner";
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

    if (!canManageUsers) {
        return (
            <div className="rounded-[20px] border border-border/50 bg-surface px-6 py-8 shadow-sm">
                <LockCard title="Нет прав на редактирование">
                    Нужны права <code className="text-foreground/80">users.manage</code> (или ROOT <code className="text-foreground/80">*</code>) для изменения данных.
                </LockCard>
            </div>
        );
    }

    return (
        <div className="rounded-[20px] border border-border/50 bg-surface shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-border/40 flex items-center justify-between bg-card/5">
                <div>
                    <div className="text-[14px] font-semibold text-foreground">Редактирование</div>
                    <p className="text-[12px] text-foreground/50 mt-0.5">
                        Обновите ФИО, логин и контактные данные.
                        {isViewingSelf && " Вы редактируете свой профиль."}
                    </p>
                </div>
                <Button
                    view="action"
                    size="l"
                    loading={isSaving}
                    onClick={handleSave}
                    className="rounded-[12px] px-6"
                >
                    Сохранить
                </Button>
            </div>

            <div className="p-6 space-y-8">
                {/* Person Data */}
                <section>
                    <div className="text-[11px] text-foreground/30 uppercase tracking-[0.15em] font-bold mb-4">Личные данные (Users)</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[12px] text-foreground/60 ml-1">Фамилия</label>
                            <TextInput
                                size="l"
                                value={draft.lastName}
                                onUpdate={(v) => setDraft((p) => ({ ...p, lastName: v }))}
                                placeholder="Фамилия"
                                controlProps={{ maxLength: 64 }}
                                className="rounded-[12px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[12px] text-foreground/60 ml-1">Имя</label>
                            <TextInput
                                size="l"
                                value={draft.firstName}
                                onUpdate={(v) => setDraft((p) => ({ ...p, firstName: v }))}
                                placeholder="Имя"
                                controlProps={{ maxLength: 64 }}
                                className="rounded-[12px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[12px] text-foreground/60 ml-1">Отчество</label>
                            <TextInput
                                size="l"
                                value={draft.middleName}
                                onUpdate={(v) => setDraft((p) => ({ ...p, middleName: v }))}
                                placeholder="Отчество"
                                controlProps={{ maxLength: 64 }}
                                className="rounded-[12px]"
                            />
                        </div>
                    </div>
                </section>

                {/* Auth Data */}
                <section>
                    <div className="text-[11px] text-foreground/30 uppercase tracking-[0.15em] font-bold mb-4">Учетная запись (Auth)</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[12px] text-foreground/60 ml-1">Логин</label>
                            <TextInput
                                size="l"
                                value={draft.login}
                                onUpdate={(v) => setDraft((p) => ({ ...p, login: sanitizeLogin(v) }))}
                                placeholder="Логин"
                                controlProps={{ maxLength: 64 }}
                                className="rounded-[12px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[12px] text-foreground/60 ml-1">Email</label>
                            <TextInput
                                size="l"
                                value={draft.email}
                                onUpdate={(v) => setDraft((p) => ({ ...p, email: v }))}
                                placeholder="example@mail.com"
                                type="email"
                                controlProps={{ maxLength: 128 }}
                                className="rounded-[12px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[12px] text-foreground/60 ml-1">Телефон</label>
                            <TextInput
                                size="l"
                                value={draft.phone}
                                onUpdate={(v) => setDraft((p) => ({ ...p, phone: sanitizePhone(v) }))}
                                placeholder="+7 (___) ___ - __ - __"
                                type="tel"
                                controlProps={{ inputMode: "tel", pattern: "[0-9+()\\-\\s]*", maxLength: 18 }}
                                className="rounded-[12px]"
                            />
                        </div>
                    </div>
                    <p className="mt-3 text-[12px] text-foreground/30 ml-1">
                        * Телефон можно оставить пустым, если привязка по номеру не требуется.
                    </p>
                </section>
            </div>
        </div>
    );
}
