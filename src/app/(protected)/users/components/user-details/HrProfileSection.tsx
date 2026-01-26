"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Icon } from "@gravity-ui/uikit";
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
    const isLiable = hrDraft.militaryRecord?.isLiable ?? false;

    return (
        <div className="space-y-8">
            {/* Header Info: Photo, IIN, Status, Dates */}
            <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 shadow-sm">
                <div className="flex flex-col xl:flex-row gap-10">
                    {/* Photo Column */}
                    <div className="flex flex-col items-center gap-5 shrink-0">
                        <div className="relative group h-40 w-40 shrink-0">
                            <div className="h-full w-full overflow-hidden rounded-[40px] border border-zinc-800 bg-zinc-950 flex items-center justify-center shadow-inner relative">
                                {profilePhotoUrl ? (
                                    <img src={profilePhotoUrl} alt="Employee" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                ) : (
                                    <div className="flex flex-col items-center gap-3 opacity-20">
                                        <span className="text-[11px] font-bold uppercase tracking-widest text-center">Нет фото</span>
                                    </div>
                                )}
                                {/* Overlay for upload */}
                                {canEditHrSelfFields && (
                                    <div className="absolute inset-0 bg-zinc-950/80 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer backdrop-blur-sm">
                                        <Icon data={ArrowUpFromLine} className="text-white mb-2" size={20} />
                                        <span className="text-white text-[10px] font-bold uppercase tracking-wider">Загрузить</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="absolute inset-0 opacity-0 cursor-pointer"
                                            disabled={photoUploading}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) onPhotoUpload(file);
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="text-center space-y-1.5">
                            <div className="text-[14px] font-bold text-zinc-100">{hrDraft.firstName} {hrDraft.lastName}</div>
                            <div className="text-[11px] font-mono font-medium text-zinc-500 uppercase tracking-wider bg-zinc-950 px-2 py-1 rounded-md border border-zinc-800/50 inline-block">
                                {hrDraft.iin || "NO IIN"}
                            </div>
                        </div>
                    </div>

                    {/* Core Info Grid */}
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8 content-start">
                        <div className="space-y-5">
                            <SectionSubHeader title="Основные данные" />
                            <FormField label="ИИН / Ref ID" required>
                                <Input
                                    value={hrDraft.iin ?? ""}
                                    onChange={(e) => updateHrDraft("iin", e.target.value)}
                                    disabled={!canEditHrAdminFields}
                                    placeholder="000000000000"
                                    className="font-mono text-[13px]"
                                />
                            </FormField>
                            <FormField label="Статус">
                                <Select
                                    value={hrDraft.status || "Active"}
                                    onValueChange={(v) => updateHrDraft("status", v)}
                                    disabled={!canEditHrAdminFields}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Выберите статус" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statusOptions.map(opt => (
                                            <SelectItem key={opt.value} value={opt.value}>{opt.content}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FormField>
                        </div>

                        <div className="space-y-5">
                            <SectionSubHeader title="Даты и сроки" />
                            <FormField label="Дата рождения">
                                <Input
                                    type="date"
                                    value={hrDraft.birthDate ?? ""}
                                    onChange={(e) => updateHrDraft("birthDate", e.target.value)}
                                    disabled={!canEditHrAdminFields}
                                />
                            </FormField>
                            <FormField label="Дата приема">
                                <Input
                                    type="date"
                                    value={hrDraft.hireDate ?? ""}
                                    onChange={(e) => updateHrDraft("hireDate", e.target.value)}
                                    disabled={!canEditHrAdminFields}
                                />
                            </FormField>
                        </div>

                        <div className="space-y-5">
                            <SectionSubHeader title="Биометрия" />
                            <FormField label="Пол">
                                <Select
                                    value={hrDraft.gender || undefined}
                                    onValueChange={(v) => updateHrDraft("gender", v)}
                                    disabled={!canEditHrAdminFields}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Не указан" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {genderOptions.map(opt => (
                                            <SelectItem key={opt.value} value={opt.value}>{opt.content}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FormField>
                            <FormField label="Группа крови">
                                <Select
                                    value={hrDraft.bloodType || undefined}
                                    onValueChange={(v) => updateHrDraft("bloodType", v)}
                                    disabled={!canEditHrAdminFields}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Не указана" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {bloodTypeOptions.map(opt => (
                                            <SelectItem key={opt.value} value={opt.value}>{opt.content}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FormField>
                        </div>
                    </div>
                </div>
            </div>

            {/* Identity & Origin */}
            <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 space-y-8">
                <SectionSubHeader title="Дополнительные сведения" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <FormField label="Место рождения">
                        <Input
                            value={hrDraft.placeOfBirth ?? ""}
                            onChange={(e) => updateHrDraft("placeOfBirth", e.target.value)}
                            disabled={!canEditHrAdminFields}
                        />
                    </FormField>
                    <FormField label="Гражданство">
                        <Input
                            value={hrDraft.citizenship ?? ""}
                            onChange={(e) => updateHrDraft("citizenship", e.target.value)}
                            disabled={!canEditHrAdminFields}
                            placeholder="KZ"
                            className="uppercase"
                        />
                    </FormField>
                    <FormField label="Группа инвалидности">
                        <Select
                            value={hrDraft.disabilityGroup || "None"}
                            onValueChange={(v) => updateHrDraft("disabilityGroup", v)}
                            disabled={!canEditHrAdminFields}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Нет" />
                            </SelectTrigger>
                            <SelectContent>
                                {disabilityOptions.map(opt => (
                                    <SelectItem key={opt.value} value={opt.value}>{opt.content}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Разм. одежды">
                            <Input
                                value={hrDraft.clothingSize ?? ""}
                                onChange={(e) => updateHrDraft("clothingSize", e.target.value)}
                                disabled={!canEditHrSelfFields}
                                placeholder="L"
                            />
                        </FormField>
                        <FormField label="Разм. обуви">
                            <Input
                                type="number"
                                value={hrDraft.shoeSize?.toString() ?? ""}
                                onChange={(e) => updateHrDraft("shoeSize", parseInt(e.target.value) || null)}
                                disabled={!canEditHrSelfFields}
                                placeholder="42"
                            />
                        </FormField>
                    </div>
                </div>
            </div>

            {/* Contacts & Addresses Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Contacts */}
                <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 space-y-6">
                    <SectionSubHeader title="Контакты" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField label="Личный Email" required>
                            <Input
                                value={hrDraft.personalEmail ?? ""}
                                onChange={(e) => updateHrDraft("personalEmail", e.target.value)}
                                disabled={!canEditHrSelfFields}
                                placeholder="name@example.com"
                            />
                        </FormField>
                        <FormField label="Личный Телефон" required>
                            <Input
                                value={hrDraft.personalPhone ?? ""}
                                onChange={(e) => updateHrDraft("personalPhone", e.target.value)}
                                disabled={!canEditHrSelfFields}
                                placeholder="+7 (700) 000-00-00"
                            />
                        </FormField>
                    </div>
                </div>

                {/* Bank Details */}
                <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 space-y-6">
                    <SectionSubHeader title="Банковские реквизиты" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField label="IBAN">
                            <Input
                                value={hrDraft.bankDetails?.iban ?? ""}
                                onChange={(e) => updateHrDraftNested("bankDetails", { iban: e.target.value })}
                                disabled={!canEditHrAdminFields}
                                className="font-mono text-[12px] uppercase"
                                placeholder="KZ..."
                            />
                        </FormField>
                        <FormField label="Название банка">
                            <Input
                                value={hrDraft.bankDetails?.bankName ?? ""}
                                onChange={(e) => updateHrDraftNested("bankDetails", { bankName: e.target.value })}
                                disabled={!canEditHrAdminFields}
                            />
                        </FormField>
                    </div>
                </div>
            </div>

            {/* Dual Column Addresses */}
            <div className="grid grid-cols-1 gap-8">
                <AddressBlock
                    title="Адрес регистрации"
                    values={hrDraft.registrationAddress}
                    onUpdate={(v) => updateHrDraftNested("registrationAddress", v)}
                    disabled={!canEditHrSelfFields}
                />
                <AddressBlock
                    title="Адрес проживания"
                    values={hrDraft.residentialAddress}
                    onUpdate={(v) => updateHrDraftNested("residentialAddress", v)}
                    disabled={!canEditHrSelfFields}
                />
            </div>

            {/* Military Section */}
            <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 space-y-6 overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-800/50 pb-4">
                    <SectionSubHeader title="Воинский учет" />
                    <div className="flex items-center gap-4">
                        <Label htmlFor="mil-switch" className="text-[11px] font-bold text-zinc-400 uppercase tracking-tighter cursor-pointer">Военнообязанный</Label>
                        <Switch
                            id="mil-switch"
                            checked={isLiable}
                            disabled={!canEditHrAdminFields}
                            onCheckedChange={(checked) => updateHrDraftNested("militaryRecord", { isLiable: checked })}
                        />
                    </div>
                </div>

                {isLiable && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-top-2 duration-300">
                        <FormField label="Звание">
                            <Input
                                value={hrDraft.militaryRecord?.rank ?? ""}
                                onChange={(e) => updateHrDraftNested("militaryRecord", { rank: e.target.value })}
                                disabled={!canEditHrAdminFields}
                            />
                        </FormField>
                        <FormField label="ВУС (Код)">
                            <Input
                                value={hrDraft.militaryRecord?.vusCode ?? ""}
                                onChange={(e) => updateHrDraftNested("militaryRecord", { vusCode: e.target.value })}
                                disabled={!canEditHrAdminFields}
                            />
                        </FormField>
                        <FormField label="Военкомат">
                            <Input
                                value={hrDraft.militaryRecord?.localOffice ?? ""}
                                onChange={(e) => updateHrDraftNested("militaryRecord", { localOffice: e.target.value })}
                                disabled={!canEditHrAdminFields}
                            />
                        </FormField>
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="sticky bottom-0 pt-6 pb-2 bg-gradient-to-t from-zinc-950 via-zinc-950/95 to-transparent flex justify-end z-10">
                <Button
                    size="lg"
                    onClick={onSave}
                    disabled={saveLoading}
                    className="rounded-[16px] px-12 h-[52px] text-[14px] font-bold tracking-tight shadow-xl shadow-black/40 transition-all hover:scale-[1.01] active:scale-[0.99] bg-zinc-100 text-zinc-950 hover:bg-white"
                >
                    {saveLoading ? "Сохранение..." : "Сохранить изменения"}
                </Button>
            </div>
        </div>
    );
}

function SectionSubHeader({ title }: { title: string }) {
    return (
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.25em] ml-1 mb-1">
            {title}
        </h3>
    );
}

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
    return (
        <div className="space-y-2.5">
            <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1 flex items-center gap-1">
                {label}
                {required && <span className="text-red-500/60">*</span>}
            </Label>
            {children}
        </div>
    );
}

function AddressBlock({
    title,
    values,
    onUpdate,
    disabled
}: {
    title: string;
    values?: any;
    onUpdate: (v: any) => void;
    disabled: boolean
}) {
    return (
        <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 space-y-6">
            <SectionSubHeader title={title} />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <FormField label="Регион">
                    <Input value={values?.region || ""} onChange={(e) => onUpdate({ region: e.target.value })} disabled={disabled} />
                </FormField>
                <FormField label="Район">
                    <Input value={values?.district || ""} onChange={(e) => onUpdate({ district: e.target.value })} disabled={disabled} />
                </FormField>
                <FormField label="Город">
                    <Input value={values?.city || ""} onChange={(e) => onUpdate({ city: e.target.value })} disabled={disabled} />
                </FormField>
                <FormField label="Улица">
                    <Input value={values?.street || ""} onChange={(e) => onUpdate({ street: e.target.value })} disabled={disabled} />
                </FormField>
                <div className="grid grid-cols-2 gap-6">
                    <FormField label="Дом">
                        <Input value={values?.building || ""} onChange={(e) => onUpdate({ building: e.target.value })} disabled={disabled} />
                    </FormField>
                    <FormField label="Квартира">
                        <Input value={values?.flat || ""} onChange={(e) => onUpdate({ flat: e.target.value })} disabled={disabled} />
                    </FormField>
                </div>
            </div>
        </div>
    );
}
