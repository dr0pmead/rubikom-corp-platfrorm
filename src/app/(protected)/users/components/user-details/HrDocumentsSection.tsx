"use client";

import { useRef, useState } from "react";
import { Button, Icon, TextInput, Select } from "@gravity-ui/uikit";
import { File as FileIcon, TrashBin, ArrowUpFromLine } from "@gravity-ui/icons";
import { UploadCloud } from "lucide-react";
import type { EmployeeDocumentDto } from "@/lib/hr/api";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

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
    onDownloadFile: (userId: string, fileId: string, name?: string) => Promise<{ ok: true } | { ok: false; status: number; error: string }>;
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
    onDownloadFile,
}: HrDocumentsSectionProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canSubmit = docForm.number.trim().length > 0 && !docUploading;

    const labelClass = "text-[11px] font-semibold text-foreground/70 flex items-center mb-1.5";
    const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

    async function handleDownload(fileId: string, name?: string) {
        setDownloadingId(fileId);
        try {
            const res = await onDownloadFile(userId, fileId, name);
            if (!res.ok) {
                toast.error(res.error);
            }
        } finally {
            setDownloadingId((prev) => (prev === fileId ? null : prev));
        }
    }

    return (
        <div className="space-y-12">
            {/* Upload Document Form */}
            {canEditHr && (
                <div className="space-y-6">
                    <div className={sectionTitleClass}>Новый документ</div>

                    <div className="space-y-6">
                        <div className="w-full md:w-[400px]">
                            <FormField label="Тип документа" className={labelClass}>
                                <Select
                                    value={[docForm.type]}
                                    onUpdate={(v) => setDocForm({ ...docForm, type: v[0] })}
                                    options={documentTypeOptions}
                                    placeholder="Выберите тип документа"
                                    width="max"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField label="Номер документа *" className={labelClass}>
                                <TextInput
                                    value={docForm.number}
                                    onUpdate={(v) => setDocForm({ ...docForm, number: v })}
                                    placeholder="Номер"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                            <FormField label="Серия" className={labelClass}>
                                <TextInput
                                    value={docForm.series}
                                    onUpdate={(v) => setDocForm({ ...docForm, series: v })}
                                    placeholder="Серия"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                            <FormField label="Дата выдачи" className={labelClass}>
                                <input
                                    type="date"
                                    className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm"
                                    value={docForm.issueDate}
                                    onChange={(e) => setDocForm({ ...docForm, issueDate: e.target.value })}
                                />
                            </FormField>
                            <FormField label="Срок действия" className={labelClass}>
                                <input
                                    type="date"
                                    className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm"
                                    value={docForm.expiryDate}
                                    onChange={(e) => setDocForm({ ...docForm, expiryDate: e.target.value })}
                                />
                            </FormField>
                            <FormField label="Кем выдан" className={labelClass}>
                                <TextInput
                                    value={docForm.issuedBy}
                                    onUpdate={(v) => setDocForm({ ...docForm, issuedBy: v })}
                                    placeholder="Орган выдачи"
                                    size="l"
                                    view="normal"
                                />
                            </FormField>
                        </div>

                        <div
                            className={cn(
                                "border-2 border-dashed rounded-xl p-8 transition-all text-center cursor-pointer group/drop",
                                isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"
                            )}
                            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDragging(false);
                                if (e.dataTransfer.files?.length) setDocFile(e.dataTransfer.files[0]);
                            }}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
                                hidden
                                onChange={(e) => e.target.files?.length && setDocFile(e.target.files[0])}
                            />
                            <div className="flex flex-col items-center gap-3 text-muted-foreground">
                                <div className={cn("p-3 rounded-full transition-colors", isDragging ? "bg-primary/20 text-primary" : "bg-muted/50 group-hover/drop:text-primary")}>
                                    <UploadCloud size={24} />
                                </div>
                                <div className="text-sm">
                                    <span className="font-semibold text-foreground">Нажмите для загрузки</span> или перетащите файл
                                </div>
                                {docFile && (
                                    <div className="flex items-center gap-2 text-sm text-primary font-bold mt-2 bg-primary/10 px-3 py-1.5 rounded-md">
                                        <Icon data={FileIcon} size={16} />
                                        {docFile.name}
                                    </div>
                                )}
                            </div>
                        </div>

                        <Button
                            size="l"
                            view="action"
                            onClick={onAddDocument}
                            loading={docUploading}
                            disabled={!canSubmit}
                            className="w-full"
                        >
                            Сохранить документ
                        </Button>
                    </div>
                </div>
            )}

            {/* Documents List */}
            <div className="space-y-6">
                <div className={sectionTitleClass}>Загруженные документы</div>

                {documents.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center border-dashed border border-border/60 rounded-lg">
                        <div className="text-[13px] text-muted-foreground italic">Основные документы не загружены</div>
                    </div>
                ) : (
                    documents.map((doc) => {
                        const typeLabel = documentTypeOptions.find(opt => opt.value === doc.type)?.content || doc.type;
                        const isLocked = !!doc.scanFileId;

                        return (
                            <div key={doc.id} className="group/doc rounded-lg border border-border bg-background p-5 flex flex-col md:flex-row items-start md:items-center gap-6 hover:border-foreground/20 transition-all shadow-sm">
                                <div className="h-14 w-14 shrink-0 rounded-md bg-muted/20 border border-border flex items-center justify-center text-primary/70">
                                    <Icon data={FileIcon} size={28} />
                                </div>

                                <div className="flex-1 min-w-0 w-full">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="text-[15px] font-bold text-foreground">{typeLabel}</span>
                                        <span className="px-2 py-0.5 rounded-md bg-muted/40 border border-border text-[11px] font-mono text-muted-foreground">
                                            {doc.series ? `${doc.series} ` : ""}№ {doc.number}
                                        </span>
                                        {isLocked && (
                                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30">
                                                Защищено
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-2">
                                        <div className="text-[12px] text-muted-foreground font-medium flex items-center gap-2">
                                            <span className="uppercase tracking-tighter opacity-60 font-bold text-[10px]">Выдан:</span>
                                            <span className="text-foreground">{doc.issuedBy || "—"}</span>
                                            {doc.issueDate && <span className="opacity-30">|</span>}
                                            {doc.issueDate && <span>{doc.issueDate}</span>}
                                        </div>
                                        {doc.expiryDate && (
                                            <div className="text-[12px] text-muted-foreground font-medium flex items-center gap-2">
                                                <span className="uppercase tracking-tighter opacity-60 font-bold text-[10px]">Действует до:</span>
                                                <span className="text-foreground">{doc.expiryDate}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 w-full md:w-auto mt-2 md:mt-0">
                                    {doc.scanFileId && (
                                        <Button
                                            view="outlined"
                                            size="m"
                                            loading={downloadingId === doc.scanFileId}
                                            onClick={() => handleDownload(doc.scanFileId!, doc.number)}
                                            className="flex-1 md:flex-none h-9 px-4 text-[12px] font-bold whitespace-nowrap"
                                        >
                                            Скачать скан
                                        </Button>
                                    )}
                                    {canEditHr && !isLocked && (
                                        <Button
                                            view="flat"
                                            size="m"
                                            onClick={() => onDeleteDocument(doc.id)}
                                            className="h-9 w-9 rounded-md text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10"
                                        >
                                            <Icon data={TrashBin} size={18} />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div >
    );
}

function FormField({ label, children, className, labelClass }: { label: string; children: React.ReactNode; className?: string, labelClass?: string }) {
    return (
        <div className={cn("space-y-1", className)}>
            <label className={labelClass ?? "text-[11px] font-semibold text-foreground/70 flex items-center mb-1.5"}>
                {label}
            </label>
            {children}
        </div>
    );
}
