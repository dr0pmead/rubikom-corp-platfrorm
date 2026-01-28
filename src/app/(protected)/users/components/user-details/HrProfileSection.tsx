"use client";

import React from "react";
import { Button, Icon, TextInput, Select } from "@gravity-ui/uikit";
import { Switch } from "@/components/ui/switch";
import { ArrowUpFromLine, CircleInfo } from "@gravity-ui/icons";
import type { HrProfileResponse } from "@/lib/hr/api";
import { cn } from "@/lib/utils";

const genderOptions = [
    { value: "Male", content: "Мужской" },
    { value: "Female", content: "Женский" },
];

const statusOptions = [
    { value: "Active", content: "Активен" },
    { value: "Probation", content: "Испытательный" },
    { value: "MaternityLeave", content: "Декрет" },
    { value: "Fired", content: "Уволен" },
];

const disabilityOptions = [
    { value: "None", content: "Нет" },
    { value: "Group1", content: "1 группа" },
    { value: "Group2", content: "2 группа" },
    { value: "Group3", content: "3 группа" },
    { value: "ChildDisabled", content: "Ребёнок-инвалид" },
];

const bloodTypeOptions = [
    { value: "O_POS", content: "I (Rh+)" },
    { value: "O_NEG", content: "I (Rh-)" },
    { value: "A_POS", content: "II (Rh+)" },
    { value: "A_NEG", content: "II (Rh-)" },
    { value: "B_POS", content: "III (Rh+)" },
    { value: "B_NEG", content: "III (Rh-)" },
    { value: "AB_POS", content: "IV (Rh+)" },
    { value: "AB_NEG", content: "IV (Rh-)" },
];

interface HrProfileSectionProps {
    hrDraft: Partial<HrProfileResponse>;
    updateHrDraft: <K extends keyof HrProfileResponse>(path: K, value: HrProfileResponse[K]) => void;
    updateHrDraftNested: <K extends keyof HrProfileResponse>(key: K, patch: Record<string, unknown>) => void;
    canEditHrSelfFields: boolean;
    canEditHrAdminFields: boolean;
    photoUploading: boolean;
    profilePhotoUrl: string | null;
    onPhotoUpload: (file: File) => void;
    onSave: () => void;
    saveLoading: boolean;
}

export function HrProfileSection({
    hrDraft,
    updateHrDraft,
    updateHrDraftNested,
    canEditHrSelfFields,
    canEditHrAdminFields,
    photoUploading,
    profilePhotoUrl,
    onPhotoUpload,
    onSave,
    saveLoading,
}: HrProfileSectionProps) {
    const labelClass = "text-[11px] font-semibold text-foreground/70 flex items-center mb-1.5";
    const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

    const isLiable = hrDraft.militaryRecord?.isLiable ?? false;

    return (
        <div className="space-y-10 animate-in fade-in pb-16">
            {/* Header Info: Photo, IIN, Status, Dates */}
            <div className="flex flex-col xl:flex-row gap-10 border-b border-border/40 pb-8">
                {/* Photo Column */}
                <div className="flex flex-col items-center gap-5 shrink-0">
                    <div className="relative group h-40 w-40 shrink-0">
                        <div className="h-full w-full overflow-hidden rounded-full border border-border bg-muted/30 flex items-center justify-center shadow-inner relative">
                            {profilePhotoUrl ? (
                                <img src={profilePhotoUrl} alt="Employee" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                            ) : (
                                <div className="flex flex-col items-center gap-3 opacity-30">
                                    <span className="text-[11px] font-bold uppercase tracking-widest text-center">Нет фото</span>
                                </div>
                            )}
                            {/* Overlay for upload */}
                            {canEditHrSelfFields && (
                                <div className="absolute inset-0 bg-background/80 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer backdrop-blur-sm">
                                    <Icon data={ArrowUpFromLine} className="text-foreground mb-2" size={20} />
                                    <span className="text-foreground text-[10px] font-bold uppercase tracking-wider">Загрузить</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                        title=""
                                        disabled={photoUploading}
                                        onClick={(e) => { (e.target as HTMLInputElement).value = ''; }}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) onPhotoUpload(file);
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Core Info Grid */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8 content-start">
                    <div className="space-y-5">
                        <div className={sectionTitleClass}>Основные данные</div>
                        <div className="space-y-4">
                            <FormField label="ИИН / Ref ID" required className={labelClass}>
                                <TextInput
                                    value={hrDraft.iin ?? ""}
                                    onUpdate={(v) => {
                                        const clean = v.replace(/\D/g, "").slice(0, 12);
                                        updateHrDraft("iin", clean);
                                    }}
                                    disabled={!canEditHrAdminFields}
                                    placeholder="000000000000"
                                    className="w-full font-mono"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                            <FormField label="Статус" className={labelClass}>
                                <Select
                                    value={[hrDraft.status || "Active"]}
                                    onUpdate={(v) => updateHrDraft("status", v[0])}
                                    disabled={!canEditHrAdminFields}
                                    options={statusOptions}
                                    placeholder="Выберите статус"
                                    width="max"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div className={sectionTitleClass}>Даты и сроки</div>
                        <div className="space-y-4">
                            <FormField label="Дата рождения" required className={labelClass}>
                                <TextInput
                                    type="date"
                                    value={hrDraft.birthDate ?? ""}
                                    onUpdate={(v) => updateHrDraft("birthDate", v)}
                                    disabled={!canEditHrAdminFields}
                                    size="l"
                                    view="normal"
                                    className="w-full"
                                />
                            </FormField>
                            <FormField label="Дата приема" required className={labelClass}>
                                <TextInput
                                    type="date"
                                    value={hrDraft.hireDate ?? ""}
                                    onUpdate={(v) => updateHrDraft("hireDate", v)}
                                    disabled={!canEditHrAdminFields}
                                    size="l"
                                    view="normal"
                                    className="w-full"
                                />
                            </FormField>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div className={sectionTitleClass}>Биометрия</div>
                        <div className="space-y-4">
                            <FormField label="Пол" className={labelClass}>
                                <Select
                                    value={hrDraft.gender ? [hrDraft.gender] : []}
                                    onUpdate={(v) => updateHrDraft("gender", v[0])}
                                    disabled={!canEditHrAdminFields}
                                    options={genderOptions}
                                    placeholder="Не указан"
                                    width="max"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                            <FormField label="Группа крови" className={labelClass}>
                                <Select
                                    value={hrDraft.bloodType ? [hrDraft.bloodType] : []}
                                    onUpdate={(v) => updateHrDraft("bloodType", v[0])}
                                    disabled={!canEditHrAdminFields}
                                    options={bloodTypeOptions}
                                    placeholder="Не указана"
                                    width="max"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                        </div>
                    </div>
                </div>
            </div>

            {/* Identity & Origin */}
            <div className="space-y-6">
                <div className={sectionTitleClass}>Дополнительные сведения</div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <FormField label="Место рождения" className={labelClass}>
                        <TextInput
                            value={hrDraft.placeOfBirth ?? ""}
                            onUpdate={(v) => updateHrDraft("placeOfBirth", v)}
                            disabled={!canEditHrAdminFields}
                            size="l"
                            view="normal"
                            className="w-full"
                        />
                    </FormField>
                    <FormField label="Гражданство" className={labelClass}>
                        <TextInput
                            value={hrDraft.citizenship ?? ""}
                            onUpdate={(v) => updateHrDraft("citizenship", v)}
                            disabled={!canEditHrAdminFields}
                            placeholder="KZ"
                            className="w-full uppercase"
                            size="l"
                            view="normal"
                        />
                    </FormField>
                    <FormField label="Группа инвалидности" className={labelClass}>
                        <Select
                            value={[hrDraft.disabilityGroup || "None"]}
                            onUpdate={(v) => updateHrDraft("disabilityGroup", v[0])}
                            disabled={!canEditHrAdminFields}
                            options={disabilityOptions}
                            placeholder="Нет"
                            width="max"
                            size="l"
                            view="normal"
                        />
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Одежда" className={labelClass}>
                            <TextInput
                                value={hrDraft.clothingSize ?? ""}
                                onUpdate={(v) => updateHrDraft("clothingSize", v)}
                                disabled={!canEditHrSelfFields}
                                placeholder="L"
                                size="l"
                                view="normal"
                                className="w-full"
                            />
                        </FormField>
                        <FormField label="Обувь" className={labelClass}>
                            <TextInput
                                type="number"
                                value={hrDraft.shoeSize?.toString() ?? ""}
                                onUpdate={(v) => updateHrDraft("shoeSize", parseInt(v) || null)}
                                disabled={!canEditHrSelfFields}
                                placeholder="42"
                                size="l"
                                view="normal"
                                className="w-full"
                            />
                        </FormField>
                    </div>
                </div>
            </div>

            {/* Contacts & Addresses Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 border-t border-border/40 pt-8">
                {/* Contacts */}
                <div className="space-y-6">
                    <div className={sectionTitleClass}>Контакты</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField label="Личный Email" required className={labelClass}>
                            <TextInput
                                value={hrDraft.personalEmail ?? ""}
                                onUpdate={(v) => updateHrDraft("personalEmail", v)}
                                disabled={!canEditHrSelfFields}
                                placeholder="name@example.com"
                                size="l"
                                view="normal"
                                className="w-full"
                            />
                        </FormField>
                        <FormField label="Личный Телефон" required className={labelClass}>
                            <TextInput
                                value={hrDraft.personalPhone ?? ""}
                                onUpdate={(v) => {
                                    // Allow clearing
                                    if (!v || v.length < 3) {
                                        updateHrDraft("personalPhone", "");
                                        return;
                                    }
                                    // Extract digits
                                    let digits = v.replace(/\D/g, "");
                                    if (!digits) {
                                        updateHrDraft("personalPhone", "");
                                        return;
                                    }

                                    // Normalize start
                                    if (digits[0] === "8") digits = "7" + digits.slice(1);
                                    if (digits[0] !== "7") digits = "7" + digits;

                                    // Truncate to 11 chars (7 + 10 digits)
                                    digits = digits.slice(0, 11);

                                    // Format
                                    let fmt = "+7";
                                    if (digits.length > 1) fmt += " (" + digits.slice(1, 4);
                                    if (digits.length >= 5) fmt += ") " + digits.slice(4, 7);
                                    if (digits.length >= 8) fmt += " " + digits.slice(7, 9);
                                    if (digits.length >= 10) fmt += " " + digits.slice(9, 11);

                                    updateHrDraft("personalPhone", fmt);
                                }}
                                onFocus={() => {
                                    if (!hrDraft.personalPhone) updateHrDraft("personalPhone", "+7 (");
                                }}
                                disabled={!canEditHrSelfFields}
                                placeholder="+7 (700) 000-00-00"
                                size="l"
                                view="normal"
                                className="w-full"
                            />
                        </FormField>
                    </div>
                </div>

                {/* Bank Details */}
                <div className="space-y-6">
                    <div className={sectionTitleClass}>Банковские реквизиты</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField label="IBAN" className={labelClass}>
                            <TextInput
                                value={hrDraft.bankDetails?.iban ?? ""}
                                onUpdate={(v) => updateHrDraftNested("bankDetails", { iban: v })}
                                disabled={!canEditHrSelfFields}
                                className="w-full font-mono uppercase"
                                placeholder="KZ..."
                                size="l"
                                view="normal"
                            />
                        </FormField>
                        <FormField label="Название банка" className={labelClass}>
                            <TextInput
                                value={hrDraft.bankDetails?.bankName ?? ""}
                                onUpdate={(v) => updateHrDraftNested("bankDetails", { bankName: v })}
                                disabled={!canEditHrAdminFields}
                                size="l"
                                view="normal"
                                className="w-full"
                                placeholder="Kaspi Bank"
                            />
                        </FormField>
                    </div>
                </div>
            </div>

            {/* Dual Column Addresses */}
            <div className="grid grid-cols-1 gap-8 border-t border-border/40 pt-8">
                <AddressBlock
                    title="Адрес регистрации"
                    values={hrDraft.registrationAddress}
                    onUpdate={(v) => updateHrDraftNested("registrationAddress", v)}
                    disabled={!canEditHrSelfFields}
                    sectionTitleClass={sectionTitleClass}
                    labelClass={labelClass}
                />
                <AddressBlock
                    title="Адрес проживания"
                    values={hrDraft.residentialAddress}
                    onUpdate={(v) => updateHrDraftNested("residentialAddress", v)}
                    disabled={!canEditHrSelfFields}
                    sectionTitleClass={sectionTitleClass}
                    labelClass={labelClass}
                />
            </div>

            {/* Military Section */}
            <div className="space-y-3 border-t border-border/40 pt-4">
                <div className="flex items-center justify-between">
                    <div className={sectionTitleClass.replace("mb-4", "mb-0")}>Воинский учет</div>
                    <div className="flex items-center gap-3">
                        <label htmlFor="mil-switch" className="text-[11px] font-bold text-muted-foreground uppercase tracking-tighter cursor-pointer">Военнообязанный</label>
                        <Switch
                            id="mil-switch"
                            checked={isLiable}
                            disabled={!canEditHrAdminFields}
                            onCheckedChange={(checked) => updateHrDraftNested("militaryRecord", { isLiable: checked })}
                            className="scale-90"
                        />
                    </div>
                </div>

                {isLiable && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-in slide-in-from-top-2 duration-300">
                        <FormField label="Звание" className={labelClass}>
                            <TextInput
                                value={hrDraft.militaryRecord?.rank ?? ""}
                                onUpdate={(v) => updateHrDraftNested("militaryRecord", { rank: v })}
                                disabled={!canEditHrAdminFields}
                                size="l"
                                view="normal"
                                className="w-full"
                                placeholder="Рядовой"
                            />
                        </FormField>
                        <FormField label="ВУС (Код)" className={labelClass}>
                            <TextInput
                                value={hrDraft.militaryRecord?.vusCode ?? ""}
                                onUpdate={(v) => updateHrDraftNested("militaryRecord", { vusCode: v })}
                                disabled={!canEditHrAdminFields}
                                size="l"
                                view="normal"
                                className="w-full"
                                placeholder="000000"
                            />
                        </FormField>
                        <FormField label="Военкомат" className={labelClass}>
                            <TextInput
                                value={hrDraft.militaryRecord?.localOffice ?? ""}
                                onUpdate={(v) => updateHrDraftNested("militaryRecord", { localOffice: v })}
                                disabled={!canEditHrAdminFields}
                                size="l"
                                view="normal"
                                className="w-full"
                                placeholder="УДО г. Алматы"
                            />
                        </FormField>
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="sticky bottom-0 pt-6 pb-2 bg-gradient-to-t from-background via-background/95 to-transparent flex justify-end z-10">
                <Button
                    size="l"
                    onClick={onSave}
                    loading={saveLoading}
                    view="action"
                >
                    Сохранить изменения
                </Button>
            </div>
        </div>
    );
}

function FormField({ label, required, children, className }: { label: string; required?: boolean; children: React.ReactNode; className?: string }) {
    return (
        <div className="space-y-1">
            <label className={className}>
                {label}
                {required && <span className="text-destructive ml-0.5">*</span>}
            </label>
            {children}
        </div>
    );
}

function AddressBlock({
    title,
    values,
    onUpdate,
    disabled,
    sectionTitleClass,
    labelClass
}: {
    title: string;
    values?: any;
    onUpdate: (v: any) => void;
    disabled: boolean;
    sectionTitleClass: string;
    labelClass: string;
}) {
    return (
        <div className="space-y-6">
            <div className={sectionTitleClass}>{title}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <FormField label="Регион" className={labelClass}>
                    <TextInput size="l" view="normal" className="w-full" value={values?.region || ""} onUpdate={(v) => onUpdate({ region: v })} disabled={disabled} placeholder="Алматинская обл." />
                </FormField>
                <FormField label="Район" className={labelClass}>
                    <TextInput size="l" view="normal" className="w-full" value={values?.district || ""} onUpdate={(v) => onUpdate({ district: v })} disabled={disabled} placeholder="Карасайский р-н" />
                </FormField>
                <FormField label="Город" className={labelClass}>
                    <TextInput size="l" view="normal" className="w-full" value={values?.city || ""} onUpdate={(v) => onUpdate({ city: v })} disabled={disabled} placeholder="Каскелен" />
                </FormField>
                <FormField label="Улица" className={labelClass}>
                    <TextInput size="l" view="normal" className="w-full" value={values?.street || ""} onUpdate={(v) => onUpdate({ street: v })} disabled={disabled} placeholder="Абылай Хана" />
                </FormField>
                <div className="grid grid-cols-2 gap-6">
                    <FormField label="Дом" className={labelClass}>
                        <TextInput size="l" view="normal" className="w-full" value={values?.building || ""} onUpdate={(v) => onUpdate({ building: v })} disabled={disabled} placeholder="10" />
                    </FormField>
                    <FormField label="Квартира" className={labelClass}>
                        <TextInput size="l" view="normal" className="w-full" value={values?.flat || ""} onUpdate={(v) => onUpdate({ flat: v })} disabled={disabled} placeholder="25" />
                    </FormField>
                </div>
            </div>
        </div>
    );
}
