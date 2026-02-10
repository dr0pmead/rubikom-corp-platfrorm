import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { Button } from "@/components/rplus-ui/Button";
import { cn } from "@/lib/utils";

export interface PageCreateTab {
    value: string;
    label: string;
    icon?: any;
    hidden?: boolean;
    disabled?: boolean;
}

interface PageCreateProps {
    title: string;
    backUrl: string;
    breadcrumbs?: { text: string; action?: () => void; current?: boolean }[];
    onSave?: () => void;
    isSaving?: boolean;
    children: ReactNode;
    actions?: ReactNode; // Optional extra actions
    tabs?: PageCreateTab[];
    activeTab?: string;
    onTabChange?: (value: string) => void;
    saveLabel?: string;
    savingLabel?: string;
}

export function PageCreate({
    title,
    backUrl,
    breadcrumbs,
    onSave,
    isSaving,
    children,
    actions,
    tabs,
    activeTab,
    onTabChange,
    saveLabel = "Создать",
    savingLabel = "Создание..."
}: PageCreateProps) {
    const router = useRouter();

    return (
        <PageDetail
            title={title}
            onBack={() => router.push(backUrl)}
            variant="transparent"
            breadcrumbs={breadcrumbs}
            actions={
                onSave ? (
                    <div className="flex items-center gap-2">
                        <Button size="l" view="action" onClick={onSave} disabled={isSaving}>
                            {isSaving ? savingLabel : saveLabel}
                        </Button>
                        {actions}
                    </div>
                ) : actions
            }
        >
            <div className="w-full flex flex-col min-h-full pb-12">
                <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden min-h-[500px] flex flex-col">
                    {tabs && tabs.length > 0 && (
                        <div className="flex items-center gap-1 border-b border-border/40 px-6 bg-card sticky top-0 z-10">
                            {tabs.filter(t => !t.hidden).map(tab => (
                                <button
                                    key={tab.value}
                                    onClick={() => !tab.disabled && onTabChange?.(tab.value)}
                                    disabled={tab.disabled}
                                    className={cn(
                                        "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px] flex items-center gap-2",
                                        activeTab === tab.value
                                            ? "border-brand-500 text-foreground"
                                            : "border-transparent text-muted-foreground hover:text-foreground/80",
                                        tab.disabled && "opacity-50 cursor-not-allowed"
                                    )}
                                >
                                    {tab.icon && <tab.icon className="w-4 h-4" />}
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    )}
                    {children}
                </div>
            </div>
        </PageDetail>
    );
}
