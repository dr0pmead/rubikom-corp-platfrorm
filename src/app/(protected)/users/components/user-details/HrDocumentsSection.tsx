"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@gravity-ui/uikit";
import { File as FileIcon, TrashBin, ArrowUpFromLine } from "@gravity-ui/icons";
import type { EmployeeDocumentDto } from "@/lib/hr/api";
import { cn } from "@/lib/utils";

const documentTypeOptions = [
    { value: "IdentityCard_KZ", content: "Удостоверение личности (KZ)" },
    { value: "Passport_KZ", content: "Паспорт (KZ)" },
    { value: "ResidencePermit", content: "Вид на жительство" },
    { value: "DriverLicense", content: "Вод. удостоверение" },
    { value: "Diploma", content: "Диплом" },
    { value: "MilitaryID", content: "Военный билет" },
];

interface HrDocumentsSectionProps {
    documents: EmployeeDocumentDto[];
    docForm: {
        type: string;
        series: string;
        number: string;
        issueDate: string;
        expiryDate: string;
        issuedBy: string;
    };
    setDocForm: (form: any) => void;
    docFile: File | null;
    setDocFile: (file: File | null) => void;
    docUploading: boolean;
    onAddDocument: () => void;
    onDeleteDocument: (id: string) => void;
    canEditHr: boolean;
    userId: string;
    getHrFileUrl: (userId: string, fileId: string) => string;
}

export function HrDocumentsSection({
    documents,
    docForm,
    setDocForm,
    docFile,
    setDocFile,
    docUploading,
    onAddDocument,
    onDeleteDocument,
    canEditHr,
    userId,
    getHrFileUrl,
}: HrDocumentsSectionProps) {
    return (
        <div className="space-y-8">
            {/* Upload Document Form */}
            {canEditHr && (
                <div className="rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-8 space-y-8">
                    <SectionSubHeader title="Новый документ" />

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                        <div className="md:col-span-4">
                            <FormField label="Тип документа">
                                <Select
                                    value={docForm.type}
                                    onValueChange={(v) => setDocForm({ ...docForm, type: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {documentTypeOptions.map(opt => (
                                            <SelectItem key={opt.value} value={opt.value}>{opt.content}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FormField>
                        </div>

                        <div className="md:col-span-8 grid grid-cols-2 gap-4">
                            <FormField label="Серия">
                                <Input
                                    value={docForm.series}
                                    onChange={(e) => setDocForm({ ...docForm, series: e.target.value })}
                                    placeholder="—"
                                    className="font-mono"
                                />
                            </FormField>
                            <FormField label="Номер">
                                <Input
                                    value={docForm.number}
                                    onChange={(e) => setDocForm({ ...docForm, number: e.target.value })}
                                    placeholder="0000000"
                                    className="font-mono"
                                />
                            </FormField>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <FormField label="Кем выдан">
                            <Input
                                value={docForm.issuedBy}
                                onChange={(e) => setDocForm({ ...docForm, issuedBy: e.target.value })}
                                placeholder="МВД РК"
                            />
                        </FormField>
                        <FormField label="Дата выдачи">
                            <Input
                                type="date"
                                value={docForm.issueDate}
                                onChange={(e) => setDocForm({ ...docForm, issueDate: e.target.value })}
                            />
                        </FormField>
                        <FormField label="Действует до">
                            <Input
                                type="date"
                                value={docForm.expiryDate}
                                onChange={(e) => setDocForm({ ...docForm, expiryDate: e.target.value })}
                            />
                        </FormField>
                    </div>

                    <div className="pt-2 flex flex-col md:flex-row items-end gap-6 border-t border-zinc-800/40">
                        <FormField label="Скан документа" className="flex-1 w-full">
                            <label className="flex items-center gap-3 px-4 py-3 border border-zinc-800 bg-zinc-950 rounded-[12px] cursor-pointer hover:border-zinc-600 transition-colors group/upload w-full">
                                <Icon data={ArrowUpFromLine} size={16} className="text-zinc-500 group-hover/upload:text-zinc-300 transition-colors" />
                                <span className="text-[13px] font-medium text-zinc-400 group-hover/upload:text-zinc-200 transition-colors truncate flex-1">
                                    {docFile ? docFile.name : "Нажмите, чтобы выбрать файл..."}
                                </span>
                                <input type="file" hidden onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
                            </label>
                        </FormField>

                        <Button
                            size="lg"
                            onClick={onAddDocument}
                            disabled={docUploading}
                            className="w-full md:w-auto rounded-[14px] font-bold px-10 h-[50px] bg-zinc-100 text-zinc-950 hover:bg-white shadow-lg shadow-black/20"
                        >
                            {docUploading ? "Загрузка..." : "Сохранить"}
                        </Button>
                    </div>
                </div>
            )}

            {/* Documents List */}
            <div className="grid grid-cols-1 gap-4">
                {documents.length === 0 ? (
                    <div className="py-24 flex flex-col items-center justify-center border-2 border-dashed border-zinc-800/40 rounded-[32px] bg-zinc-950/20">
                        <div className="text-[14px] font-medium text-zinc-600">Основные документы не загружены</div>
                    </div>
                ) : (
                    documents.map((doc) => {
                        const typeLabel = documentTypeOptions.find(opt => opt.value === doc.type)?.content || doc.type;

                        return (
                            <div key={doc.id} className="group/doc rounded-[32px] border border-zinc-800/60 bg-zinc-900/20 p-6 flex flex-col md:flex-row items-start md:items-center gap-6 hover:border-zinc-700 hover:bg-zinc-950/40 transition-all">
                                <div className="h-16 w-16 shrink-0 rounded-[20px] bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-600 group-hover/doc:text-zinc-400 transition-colors shadow-inner">
                                    <Icon data={FileIcon} size={32} />
                                </div>

                                <div className="flex-1 min-w-0 w-full">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="text-[16px] font-bold text-zinc-100">{typeLabel}</span>
                                        <span className="px-2.5 py-1 rounded-[8px] bg-zinc-950 border border-zinc-800/60 text-[11px] font-mono text-zinc-400">
                                            {doc.series ? `${doc.series} ` : ""}№ {doc.number}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-2">
                                        <div className="text-[11px] text-zinc-500 font-medium flex items-center gap-2">
                                            <span className="uppercase tracking-tighter opacity-50 font-bold">Выдан:</span>
                                            <span className="text-zinc-400">{doc.issuedBy || "—"}</span>
                                            {doc.issueDate && <span className="opacity-40">|</span>}
                                            {doc.issueDate && <span>{doc.issueDate}</span>}
                                        </div>
                                        {doc.expiryDate && (
                                            <div className="text-[11px] text-zinc-500 font-medium flex items-center gap-2">
                                                <span className="uppercase tracking-tighter opacity-50 font-bold">Действует до:</span>
                                                <span className="text-zinc-400">{doc.expiryDate}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 w-full md:w-auto mt-2 md:mt-0">
                                    {doc.scanFileId && (
                                        <a
                                            href={getHrFileUrl(userId, doc.scanFileId)}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex-1 md:flex-none h-10 px-5 rounded-[12px] bg-zinc-950 border border-zinc-800 text-[12px] font-bold text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-all flex items-center justify-center whitespace-nowrap"
                                        >
                                            Скачать скан
                                        </a>
                                    )}
                                    {canEditHr && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => onDeleteDocument(doc.id)}
                                            className="h-10 w-10 rounded-[12px] text-zinc-600 hover:text-red-400 hover:bg-red-400/10 opacity-0 group-hover/doc:opacity-100 transition-opacity"
                                        >
                                            <Icon data={TrashBin} size={20} />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })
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
