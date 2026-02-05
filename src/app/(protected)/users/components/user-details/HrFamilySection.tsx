"use client";

import { useState } from "react";
import { Button, Icon, TextInput, Select } from "@gravity-ui/uikit";
import { Xmark, File as FileIcon, TrashBin, ArrowUpFromLine, CloudArrowUpIn } from "@gravity-ui/icons";
import { UploadCloud } from "lucide-react";
import type { FamilyMemberDto } from "@/lib/hr/api";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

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
    onOpenFile: (userId: string, fileId: string) => Promise<{ ok: true } | { ok: false; status: number; error: string }>;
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
    onOpenFile,
}: HrFamilySectionProps) {
    const [draggingMemberId, setDraggingMemberId] = useState<string | null>(null);
    const [openingId, setOpeningId] = useState<string | null>(null);

    const labelClass = "text-[11px] font-semibold text-foreground/70 flex items-center whitespace-nowrap";
    const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

    async function handleOpen(fileId: string) {
        setOpeningId(fileId);
        try {
            const res = await onOpenFile(userId, fileId);
            if (!res.ok) {
                toast.error(res.error);
            }
        } finally {
            setOpeningId((prev) => (prev === fileId ? null : prev));
        }
    }

    return (
        <div className="space-y-12">
            {/* Add Family Member Form */}
            {canEditHr && (
                <div className="space-y-6">
                    <div className={sectionTitleClass}>Добавить члена семьи</div>
                    <div className="flex flex-col md:flex-row md:items-end gap-4">
                        <div className="w-full md:w-[250px]">
                            <FormField label="Степень родства" className={labelClass}>
                                <Select
                                    value={[familyForm.relation]}
                                    onUpdate={(v) => setFamilyForm({ ...familyForm, relation: v[0] })}
                                    options={relationOptions}
                                    placeholder="Родство"
                                    width="max"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                        </div>
                        <div className="flex-1 min-w-0">
                            <FormField label="ФИО" className={labelClass}>
                                <TextInput
                                    value={familyForm.fullName}
                                    onUpdate={(v) => setFamilyForm({ ...familyForm, fullName: v })}
                                    placeholder="Фамилия Имя Отчество"
                                    size="l"
                                    view="normal"
                                    className="w-full"
                                />
                            </FormField>
                        </div>
                        <div className="w-full md:w-auto">
                            <FormField label={<span className="opacity-0 select-none">.</span>} labelClass={labelClass}>
                                <Button
                                    size="l"
                                    view="action"
                                    onClick={onAddFamily}
                                    className="w-full md:w-auto"
                                >
                                    Добавить
                                </Button>
                            </FormField>
                        </div>
                    </div>
                </div>
            )}

            {/* Family Members List */}
            <div className="space-y-6">
                <div className={sectionTitleClass}>Список членов семьи</div>

                {familyMembers.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center border-dashed border border-border/60 rounded-lg">
                        <div className="text-[13px] text-muted-foreground italic">Список членов семьи пуст</div>
                    </div>
                ) : (
                    familyMembers.map((member) => (
                        <div key={member.id} className="rounded-lg border border-border bg-background shadow-sm hover:border-foreground/20 transition-all overflow-hidden">
                            <div className="px-6 py-4 border-b border-border/40 flex items-center justify-between bg-muted/20">
                                <div>
                                    <div className="text-[15px] font-bold text-foreground">{member.fullName}</div>
                                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.15em] mt-1.5 flex items-center gap-2">
                                        <span className="text-primary/80">{relationOptions.find(r => r.value === member.relation)?.content || member.relation}</span>
                                        {member.birthDate && (
                                            <>
                                                <span className="w-1 h-1 rounded-full bg-border"></span>
                                                <span className="font-mono">{member.birthDate}</span>
                                            </>
                                        )}
                                        {member.isDependent && (
                                            <>
                                                <span className="w-1 h-1 rounded-full bg-border"></span>
                                                <span className="text-orange-500">Иждивенец</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                                {canEditHr && (
                                    <Button
                                        view="flat"
                                        size="l"
                                        onClick={() => onDeleteFamily(member.id)}
                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                    >
                                        <Icon data={TrashBin} size={16} />
                                    </Button>
                                )}
                            </div>

                            <div className="p-6 space-y-6">
                                <div>
                                    <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-3">Документы</div>
                                    {(!member.documents || member.documents.length === 0) ? (
                                        <div className="text-[12px] text-muted-foreground italic">Нет загруженных документов</div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {member.documents.map((doc) => (
                                                <div key={doc.id} className="group/doc flex items-center justify-between gap-3 p-3 rounded-md border border-border bg-muted/10 hover:bg-muted/30 transition-all">
                                                    <div className="flex items-center gap-3 overflow-hidden">
                                                        <div className="p-1.5 rounded-md bg-background border border-border text-primary/70">
                                                            <Icon data={FileIcon} size={16} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-[13px] font-semibold text-foreground truncate">{doc.title}</div>
                                                            <div className="text-[10px] text-muted-foreground truncate mt-0.5">{doc.fileName}</div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            view="flat"
                                                            size="s"
                                                            loading={openingId === doc.fileId}
                                                            onClick={() => handleOpen(doc.fileId)}
                                                            className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                                                            title="Открыть"
                                                        >
                                                            <Icon data={ArrowUpFromLine} size={14} />
                                                        </Button>
                                                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 text-[10px] font-semibold border border-emerald-500/30">
                                                            Защищено
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Document Upload for Member */}
                                {canEditHr && (
                                    <div className="pt-4 border-t border-border/40">
                                        <div className="pt-4 border-t border-border/40">
                                            <div className="space-y-4">
                                                <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Загрузить документ</div>

                                                <div
                                                    className={cn(
                                                        "border-2 border-dashed rounded-xl p-6 transition-all text-center cursor-pointer group/drop relative",
                                                        draggingMemberId === member.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"
                                                    )}
                                                    onDragOver={(e) => { e.preventDefault(); setDraggingMemberId(member.id); }}
                                                    onDragLeave={() => setDraggingMemberId(null)}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        setDraggingMemberId(null);
                                                        if (e.dataTransfer.files?.length) {
                                                            const file = e.dataTransfer.files[0];
                                                            setFamilyDocDrafts({ ...familyDocDrafts, [member.id]: { ...familyDocDrafts[member.id], file } });
                                                        }
                                                    }}
                                                    onClick={() => document.getElementById(`family-doc-${member.id}`)?.click()}
                                                >
                                                <input
                                                    id={`family-doc-${member.id}`}
                                                    type="file"
                                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
                                                    hidden
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0] || null;
                                                        setFamilyDocDrafts({ ...familyDocDrafts, [member.id]: { ...familyDocDrafts[member.id], file } });
                                                    }}
                                                />
                                                    <div className="flex flex-col items-center gap-3 text-muted-foreground">
                                                        {!familyDocDrafts[member.id]?.file ? (
                                                            <>
                                                                <div className={cn("p-2 rounded-full transition-colors", draggingMemberId === member.id ? "bg-primary/20 text-primary" : "bg-muted/50 group-hover/drop:text-primary")}>
                                                                    <UploadCloud size={20} />
                                                                </div>
                                                                <div className="text-xs">
                                                                    <span className="font-semibold text-foreground">Загрузить скан</span>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <div className="flex items-center gap-2 text-sm text-primary font-bold bg-primary/10 px-3 py-1.5 rounded-md">
                                                                <Icon data={FileIcon} size={16} />
                                                                {familyDocDrafts[member.id]?.file?.name}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex gap-4">
                                                    <div className="flex-1">
                                                        <TextInput
                                                            placeholder="Название документа (напр. Свид-во о рождении)"
                                                            value={familyDocDrafts[member.id]?.title || ""}
                                                            onUpdate={(v) => setFamilyDocDrafts({ ...familyDocDrafts, [member.id]: { ...familyDocDrafts[member.id], title: v } })}
                                                            size="l"
                                                            view="normal"
                                                            className="w-full"
                                                        />
                                                    </div>
                                                    <Button
                                                        view="action"
                                                        size="l"
                                                        onClick={() => onAddFamilyDoc(member.id)}
                                                        disabled={!familyDocDrafts[member.id]?.file || familyDocLoading[member.id]}
                                                        loading={familyDocLoading[member.id]}
                                                    >
                                                        Сохранить
                                                    </Button>
                                                </div>
                                            </div>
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

function FormField({ label, children, className, labelClass }: { label: React.ReactNode; children: React.ReactNode; className?: string, labelClass?: string }) {
    return (
        <div className={cn("flex flex-col gap-3", className)}>
            <label className={labelClass ?? "text-[11px] font-semibold text-foreground/70 flex items-center whitespace-nowrap"}>
                {label}
            </label>
            {children}
        </div>
    );
}
