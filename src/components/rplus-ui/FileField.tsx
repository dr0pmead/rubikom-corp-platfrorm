"use client";

import { forwardRef, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@gravity-ui/uikit";
import { Paperclip, Xmark, ArrowUpFromLine, File as FileIcon, Eye, ArrowDownToLine } from "@gravity-ui/icons";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { motion, AnimatePresence } from "framer-motion";

// --- Configuration ---

const BLOCKED_EXTENSIONS = new Set([
    "exe", "bat", "cmd", "sh", "php", "pl", "cgi", "jar", "app", "vbs", "ps1", "scr", "msi", "com", "pif"
]);

const SUPPORTED_ICONS = new Set([
    "ai", "avi", "bmp", "crd", "csv", "dll", "doc", "docx", "dwg", "eps", "exe", "flv",
    "giff", "html", "iso", "java", "jpg", "mdb", "mid", "mov", "mp3", "mp4", "mpeg",
    "pdf", "png", "ppt", "ps", "psd", "pub", "rar", "raw", "rss", "svg", "tiff", "txt",
    "wav", "wma", "xml", "xsl", "zip"
]);

function getFileIconPath(fileName: string): string | null {
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (ext && SUPPORTED_ICONS.has(ext)) {
        return `/file_icon/${ext.toUpperCase()}.svg`;
    }
    return null;
}

function formatFileSize(bytes: number): string {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

// --- Validator ---

interface FileValidationResult {
    isValid: boolean;
    error?: string;
}

function validateFile(file: File, accept?: string): FileValidationResult {
    const name = file.name.toLowerCase();
    const dots = name.split(".");
    const ext = dots.pop();

    if (!ext) return { isValid: false, error: "Файл без расширения недопустим" };
    if (BLOCKED_EXTENSIONS.has(ext)) return { isValid: false, error: "Тип файла запрещен" };

    const MAX_SIZE = 50 * 1024 * 1024; // 50MB
    if (file.size > MAX_SIZE) {
        return { isValid: false, error: `Размер превышает 50MB` };
    }

    // Accept check
    if (accept) {
        const acceptedTypes = accept.split(",").map(t => t.trim().toLowerCase());
        const fileType = file.type.toLowerCase();

        const isAccepted = acceptedTypes.some(type => {
            if (type.startsWith(".")) return name.endsWith(type); // Extension check
            if (type.endsWith("/*")) return fileType.startsWith(type.replace("/*", "")); // Mime group check
            return fileType === type; // Exact mime check
        });

        if (!isAccepted) {
            return { isValid: false, error: `Формат файла не поддерживается (ожидается: ${accept})` };
        }
    }

    return { isValid: true };
}

type FileValue = string | File;

interface FileFieldProps {
    value?: FileValue | FileValue[] | null;
    onUpdate?: (value: FileValue | FileValue[] | null) => void;
    placeholder?: string;
    accept?: string;
    disabled?: boolean;
    className?: string;
    label?: string;
    description?: string;
    multiple?: boolean;
    maxFiles?: number;
}

export const FileField = forwardRef<HTMLInputElement, FileFieldProps>(function FileField({
    value,
    onUpdate,
    placeholder = "Выберите файл",
    accept,
    disabled,
    className,
    label,
    description,
    multiple = false,
    maxFiles = 10
}, ref) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isHovered, setIsHovered] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [isDragActive, setIsDragActive] = useState(false);

    // Preview State
    const [previewFile, setPreviewFile] = useState<{ url: string; name: string; type: string } | null>(null);

    const BASE_BG = "var(--rplus-input-bg-base)";
    const HOVER_BG = "var(--rplus-input-bg-hover)";
    const FOCUS_BG = "var(--rplus-input-bg-focus)";

    // Flatten values
    const valuesArray = (Array.isArray(value) ? value : (value ? [value] : [])).filter(v => v !== null && v !== undefined);
    const hasValue = valuesArray.length > 0;

    const handleClick = () => {
        if (!disabled) inputRef.current?.click();
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (inputRef.current) inputRef.current.value = "";
        onUpdate?.(null);
    };

    const handleRemoveItem = (e: React.MouseEvent, index: number) => {
        e.stopPropagation();
        if (disabled) return;
        const newValues = valuesArray.filter((_, i) => i !== index);
        onUpdate?.(newValues.length ? newValues : null);
    };

    const handlePreview = (e: React.MouseEvent, item: FileValue) => {
        e.stopPropagation();
        let url = "";
        let name = "File";
        let type = "unknown";

        if (item instanceof File) {
            url = URL.createObjectURL(item);
            name = item.name;
            type = item.type;
        } else if (typeof item === "string") {
            url = item;
            const parts = item.split("/");
            name = parts.pop() || "File";
            // Simple heuristic for remote files
            const ext = name.split(".").pop()?.toLowerCase();
            if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || "")) type = "image/jpeg";
            else if (ext === 'pdf') type = "application/pdf";
        }

        if (url) {
            setPreviewFile({ url, name, type });
        }
    };

    const processFiles = (files: FileList | null) => {
        if (!files || files.length === 0) return;
        const fileList = Array.from(files);
        const validFiles: File[] = [];

        for (const file of fileList) {
            const res = validateFile(file, accept);
            if (!res.isValid) {
                toast.error(`${file.name}: ${res.error}`);
                continue;
            }
            validFiles.push(file);
        }

        if (validFiles.length === 0) return;

        const filesSelect = multiple
            ? validFiles.slice(0, maxFiles - (multiple ? valuesArray.length : 0))
            : [validFiles[0]];

        if (filesSelect.length > 0) {
            onUpdate?.(multiple ? [...valuesArray, ...filesSelect] : filesSelect[0]);
        }

        if (inputRef.current) inputRef.current.value = "";
    };

    const getItemInfo = (item: FileValue) => {
        let name = "File";
        let sizeStr = "";
        let url: string | null = null;

        if (item instanceof File) {
            name = item.name;
            sizeStr = formatFileSize(item.size);
            if (item.type.startsWith("image/")) url = URL.createObjectURL(item);
        } else if (typeof item === "string") {
            const parts = item.split("/");
            name = parts.pop() || "File";
            url = item;
        }
        return { name, sizeStr, url };
    };

    // --- Content Rendering ---
    let content: React.ReactNode;

    if (hasValue && !multiple) {
        // --- FILLED STATE (Single) ---
        const item = valuesArray[0];
        const { name, sizeStr } = getItemInfo(item);
        const iconPath = getFileIconPath(name);

        const bg = isFocused || isDragActive ? FOCUS_BG : isHovered ? HOVER_BG : BASE_BG;

        content = (
            <motion.div
                className={cn(
                    "relative flex items-center w-full min-h-[52px] px-3 py-1.5 rounded-[8px] cursor-pointer outline-none transition-colors overflow-hidden border",
                    disabled && "opacity-60 pointer-events-none"
                )}
                style={{
                    background: bg as any,
                    borderColor: "var(--border-border, rgba(0,0,0,0.1))"
                }}
                onHoverStart={() => setIsHovered(true)}
                onHoverEnd={() => setIsHovered(false)}
                onClick={handleClick}
            >
                {/* File Icon */}
                <div className="shrink-0 mr-3 flex items-center justify-center">
                    {iconPath ? (
                        <img src={iconPath} alt="" className="w-6 h-6 object-contain" />
                    ) : (
                        <Icon data={FileIcon} size={20} className="text-foreground/70" />
                    )}
                </div>

                {/* Details */}
                <div className="flex flex-col overflow-hidden mr-2 min-w-0 flex-1">
                    <span className="text-sm font-medium text-foreground truncate">{name}</span>
                    {sizeStr && <span className="text-xs text-muted-foreground leading-none mt-0.5">{sizeStr}</span>}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1">
                    <div
                        className="p-1.5 rounded-[6px] hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors"
                        onClick={(e) => handlePreview(e, item)}
                        title="Предпросмотр"
                    >
                        <Icon data={Eye} size={16} />
                    </div>
                    <div
                        className="p-1.5 rounded-[6px] hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors"
                        onClick={handleClear}
                        title="Удалить"
                    >
                        <Icon data={Xmark} size={16} />
                    </div>
                </div>
            </motion.div>
        );
    } else {
        // --- EMPTY / MULTIPLE STATE (Dashed) ---
        content = (
            <motion.div
                className={cn(
                    "relative group flex flex-col items-center justify-center gap-2 w-full min-h-[52px] px-4 py-3 rounded-lg border-2 border-dashed transition-all duration-200 cursor-pointer",
                    "bg-transparent outline-none hover:bg-muted/5",
                    isDragActive
                        ? "border-primary bg-primary/5"
                        : "border-border/40 hover:border-primary/40",
                    disabled && "opacity-50 pointer-events-none"
                )}
                onHoverStart={() => setIsHovered(true)}
                onHoverEnd={() => setIsHovered(false)}
                onDragOver={(e) => { e.preventDefault(); setIsDragActive(true); }}
                onDragLeave={() => setIsDragActive(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setIsDragActive(false);
                    if (!disabled) processFiles(e.dataTransfer.files);
                }}
                onClick={handleClick}
            >
                {valuesArray.length > 0 ? (
                    <div className="flex flex-wrap gap-2 w-full">
                        {valuesArray.map((item, i) => {
                            const { name } = getItemInfo(item);
                            const icon = getFileIconPath(name);
                            return (
                                <div key={i} className="flex items-center gap-1.5 bg-surface border border-border rounded px-2 py-1 max-w-[150px]" onClick={(e) => e.stopPropagation()}>
                                    {icon ? <img src={icon} className="w-4 h-4" /> : <Icon data={Paperclip} size={12} className="text-muted-foreground" />}
                                    <span
                                        className="text-xs truncate cursor-pointer hover:underline"
                                        onClick={(e) => handlePreview(e, item)}
                                    >
                                        {name}
                                    </span>
                                    <div className="cursor-pointer text-muted-foreground hover:text-foreground p-0.5" onClick={(e) => handleRemoveItem(e, i)}>
                                        <Icon data={Xmark} size={12} />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                ) : (
                    <div className="flex flex-row items-center gap-2 text-muted-foreground group-hover:text-foreground transition-colors">
                        <Icon
                            data={isDragActive ? ArrowUpFromLine : Paperclip}
                            size={16}
                            className={cn(isDragActive && "animate-bounce")}
                        />
                        <span className="text-sm font-medium">{placeholder}</span>
                    </div>
                )}

                <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => processFiles(e.target.files)}
                    accept={accept}
                    disabled={disabled}
                    multiple={multiple}
                />
            </motion.div>
        );
    }

    return (
        <>
            <div className={className}>
                {label && <label className="block text-[13px] font-medium text-muted-foreground mb-1.5 ml-1">{label}</label>}
                {content}
                {description && <p className="mt-2 text-[12px] text-muted-foreground ml-1">{description}</p>}
            </div>

            {/* In-App Preview Overlay */}
            <AnimatePresence>
                {previewFile && (
                    <FilePreviewOverlay file={previewFile} onClose={() => setPreviewFile(null)} />
                )}
            </AnimatePresence>
        </>
    );
});

// --- Internal Preview Overlay ---

function FilePreviewOverlay({ file, onClose }: { file: { url: string; name: string; type: string }; onClose: () => void }) {
    const isImage = file.type.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(file.name);
    const isPdf = file.type === "application/pdf" || file.name.endsWith(".pdf");

    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        // Lock body scroll
        const originalStyle = window.getComputedStyle(document.body).overflow;
        document.body.style.overflow = "hidden";
        return () => {
            setMounted(false);
            document.body.style.overflow = originalStyle;
        };
    }, []);

    if (!mounted) return null;

    return createPortal(
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative bg-background w-[95vw] max-w-[1200px] h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-border/40"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-border/5 bg-background/80 backdrop-blur-md z-10 sticky top-0">
                    <div className="flex items-center gap-3 overflow-hidden">
                        <div className="p-2 bg-muted/30 rounded-lg text-foreground/70">
                            <Icon data={isImage ? Eye : FileIcon} size={18} />
                        </div>
                        <span className="font-medium text-base truncate max-w-[600px]">{file.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <a
                            href={file.url}
                            download={file.name}
                            className="p-2.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all duration-200"
                            target="_blank"
                            title="Скачать"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Icon data={ArrowDownToLine} size={20} />
                        </a>
                        <button
                            onClick={onClose}
                            className="p-2.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all duration-200"
                            title="Закрыть"
                        >
                            <Icon data={Xmark} size={20} />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 bg-zinc-100/50 dark:bg-zinc-950 flex flex-col relative overflow-hidden">
                    {isImage ? (
                        <div className="flex-1 flex items-center justify-center bg-zinc-100/50 dark:bg-zinc-950 overflow-hidden">
                            <img src={file.url} alt={file.name} className="w-full h-full object-contain" />
                        </div>
                    ) : isPdf ? (
                        <iframe src={`${file.url}#toolbar=0&navpanes=0&scrollbar=0`} className="w-full h-full border-none flex-1 block bg-white" />
                    ) : (
                        <div className="flex flex-col items-center gap-6 text-muted-foreground justify-center p-12 h-full">
                            <div className="w-24 h-24 rounded-3xl bg-muted/30 flex items-center justify-center">
                                <Icon data={FileIcon} size={48} className="opacity-40" />
                            </div>
                            <div className="text-center space-y-2">
                                <p className="text-lg font-medium text-foreground">Предпросмотр недоступен</p>
                                <p className="text-sm opacity-60">Файл этого типа нельзя просмотреть в браузере</p>
                            </div>
                            <a
                                href={file.url}
                                download={file.name}
                                className="px-6 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-xl hover:bg-primary/90 transition-colors mt-4 shadow-sm"
                            >
                                Скачать файл
                            </a>
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>,
        document.body
    );
}
