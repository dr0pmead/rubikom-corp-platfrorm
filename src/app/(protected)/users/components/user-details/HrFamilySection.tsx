"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@gravity-ui/uikit";
import { Xmark, File as FileIcon, TrashBin, ArrowUpFromLine } from "@gravity-ui/icons";
import type { FamilyMemberDto } from "@/lib/hr/api";
import { cn } from "@/lib/utils";

const relationOptions = [
    { value: "SPOUSE", content: "Супруг(а)" },
    { value: "CHILD", content: "Ребёнок" },
    { value: "PARENT", content: "Родитель" },
];

interface HrFamilySectionProps {
    familyMembers: FamilyMemberDto[];
    familyForm: {
        relation: string;
        fullName: string;
        birthDate: string;
        isDependent: boolean;
    };
    setFamilyForm: (form: any) => void;
    onAddFamily: () => void;
    onDeleteFamily: (id: string) => void;
    familyDocDrafts: Record<string, { title: string; file: File | null }>;
    setFamilyDocDrafts: (drafts: any) => void;
    familyDocLoading: Record<string, boolean>;
    onAddFamilyDoc: (memberId: string) => void;
    onDeleteFamilyDoc: (docId: string) => void;
    canEditHr: boolean;
    userId: string;
    getHrFileUrl: (userId: string, fileId: string) => string;
}

export function HrFamilySection({
    familyMembers,
    familyForm,
    setFamilyForm,
    onAddFamily,
    onDeleteFamily,
    familyDocDrafts,
    setFamilyDocDrafts,
    familyDocLoading,
    onAddFamilyDoc,
    onDeleteFamilyDoc,
    canEditHr,
    userId,
    getHrFileUrl,
}: HrFamilySectionProps) {
    return (
        <div className="space-y-8">
            {/* Add Family Member Form */}
            {canEditHr && (
                <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 space-y-8">
                    <SectionSubHeader title="Добавить члена семьи" />
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                        <div className="md:col-span-3">
                            <FormField label="Степень родства">
                                <Select
                                    value={familyForm.relation}
                                    onValueChange={(v) => setFamilyForm({ ...familyForm, relation: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {relationOptions.map(opt => (
                                            <SelectItem key={opt.value} value={opt.value}>{opt.content}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FormField>
                        </div>
                        <div className="md:col-span-6">
                            <FormField label="ФИО">
                                <Input
                                    value={familyForm.fullName}
                                    onChange={(e) => setFamilyForm({ ...familyForm, fullName: e.target.value })}
                                    placeholder="Фамилия Имя Отчество"
                                />
                            </FormField>
                        </div>
                        <div className="md:col-span-3">
                            <Button
                                size="lg"
                                onClick={onAddFamily}
                                className="w-full rounded-[14px] font-bold bg-zinc-100 text-zinc-950 hover:bg-white transition-all shadow-lg shadow-black/20"
                            >
                                Добавить
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Family Members List */}
            <div className="space-y-6">
                {familyMembers.length === 0 ? (
                    <div className="py-24 flex flex-col items-center justify-center border-2 border-dashed border-zinc-800/40 rounded-[32px] bg-zinc-950/20">
                        <div className="text-[14px] font-medium text-zinc-600">Список членов семьи пуст</div>
                    </div>
                ) : (
                    familyMembers.map((member) => (
                        <div key={member.id} className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 overflow-hidden shadow-sm group/card transition-all hover:border-zinc-800">
                            <div className="px-8 py-5 border-b border-zinc-800/40 flex items-center justify-between bg-zinc-950/30">
                                <div>
                                    <div className="text-[16px] font-bold text-zinc-100">{member.fullName}</div>
                                    <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.15em] mt-1.5 flex items-center gap-2">
                                        <span>{relationOptions.find(r => r.value === member.relation)?.content || member.relation}</span>
                                        {member.birthDate && (
                                            <>
                                                <span className="w-1 h-1 rounded-full bg-zinc-700"></span>
                                                <span>{member.birthDate}</span>
                                            </>
                                        )}
                                        {member.isDependent && (
                                            <>
                                                <span className="w-1 h-1 rounded-full bg-zinc-700"></span>
                                                <span className="text-zinc-400">Иждивенец</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                                {canEditHr && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onDeleteFamily(member.id)}
                                        className="h-9 w-9 rounded-[10px] text-zinc-500 hover:text-red-400 hover:bg-red-400/10 transition-colors opacity-0 group-hover/card:opacity-100"
                                    >
                                        <Icon data={TrashBin} size={18} />
                                    </Button>
                                )}
                            </div>

                            <div className="p-8 space-y-8">
                                <div>
                                    <SectionSubHeader title="Документы" />
                                    {(!member.documents || member.documents.length === 0) ? (
                                        <div className="text-[12px] text-zinc-600 italic mt-2">Нет загруженных документов</div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                                            {member.documents.map((doc) => (
                                                <div key={doc.id} className="group/doc flex items-center justify-between gap-4 p-4 rounded-[20px] border border-zinc-800/60 bg-zinc-950/60 hover:bg-zinc-950 hover:border-zinc-700 transition-all">
                                                    <div className="flex items-center gap-3 overflow-hidden">
                                                        <div className="p-2.5 rounded-[14px] bg-zinc-900 border border-zinc-800 text-zinc-400">
                                                            <Icon data={FileIcon} size={18} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-[13px] font-bold text-zinc-200 truncate">{doc.title}</div>
                                                            <div className="text-[10px] font-medium text-zinc-500 truncate mt-0.5">{doc.fileName}</div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1 opacity-0 group-hover/doc:opacity-100 transition-opacity">
                                                        <a
                                                            href={getHrFileUrl(userId, doc.fileId)}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                                                            title="Открыть"
                                                        >
                                                            <Icon data={ArrowUpFromLine} size={16} />
                                                        </a>
                                                        {canEditHr && (
                                                            <button
                                                                onClick={() => onDeleteFamilyDoc(doc.id)}
                                                                className="p-2 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-red-400/10 transition-colors"
                                                                title="Удалить"
                                                            >
                                                                <Icon data={Xmark} size={16} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Document Upload for Member */}
                                {canEditHr && (
                                    <div className="pt-6 border-t border-zinc-800/30">
                                        <div className="flex flex-col xl:flex-row items-end gap-6">
                                            <FormField label="Файл документа" className="flex-1 w-full">
                                                <label className="flex items-center gap-3 px-4 py-2.5 border border-zinc-800 bg-zinc-950 rounded-[12px] cursor-pointer hover:border-zinc-600 transition-colors group/upload w-full">
                                                    <Icon data={ArrowUpFromLine} size={16} className="text-zinc-500 group-hover/upload:text-zinc-300 transition-colors" />
                                                    <span className="text-[13px] font-medium text-zinc-400 group-hover/upload:text-zinc-200 transition-colors truncate flex-1">
                                                        {familyDocDrafts[member.id]?.file?.name || "Выбрать файл..."}
                                                    </span>
                                                    <input
                                                        type="file"
                                                        hidden
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0] || null;
                                                            setFamilyDocDrafts({ ...familyDocDrafts, [member.id]: { ...familyDocDrafts[member.id], file } });
                                                        }}
                                                    />
                                                </label>
                                            </FormField>
                                            <FormField label="Название" className="w-full xl:w-[320px]">
                                                <Input
                                                    placeholder="Напр. Свидетельство о рождении"
                                                    value={familyDocDrafts[member.id]?.title || ""}
                                                    onChange={(e) => setFamilyDocDrafts({ ...familyDocDrafts, [member.id]: { ...familyDocDrafts[member.id], title: e.target.value } })}
                                                />
                                            </FormField>
                                            <Button
                                                variant="secondary"
                                                onClick={() => onAddFamilyDoc(member.id)}
                                                disabled={!familyDocDrafts[member.id]?.file || familyDocLoading[member.id]}
                                                className="w-full xl:w-auto rounded-[12px] font-bold px-8 bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                                            >
                                                {familyDocLoading[member.id] ? "Загрузка..." : "Загрузить"}
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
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

function FormField({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
    return (
        <div className={cn("space-y-2.5", className)}>
            <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">
                {label}
            </Label>
            {children}
        </div>
    );
}
