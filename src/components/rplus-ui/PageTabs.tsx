import { cn } from "@/lib/utils";
import { ReactNode } from "react";

export interface TabItem {
    id: string;
    label: ReactNode;
    content?: ReactNode;
    disabled?: boolean;
}

interface PageTabsProps {
    tabs: TabItem[];
    activeTab: string;
    onChange: (id: string) => void;
    className?: string;
    /**
     * If true, renders the content of the active tab automatically.
     * If false, you are expected to render content yourself based on activeTab.
     * Default: true
     */
    renderContent?: boolean;
}

export function PageTabs({ tabs, activeTab, onChange, className, renderContent = true }: PageTabsProps) {
    return (
        <div className={cn("flex flex-col h-full", className)}>
            <div className="flex items-center gap-1 border-b border-border/40 px-8 bg-surface/50 backdrop-blur-sm sticky top-0 z-10 w-full">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => !tab.disabled && onChange(tab.id)}
                        disabled={tab.disabled}
                        className={cn(
                            "px-4 py-3 text-[13px] font-medium border-b-2 transition-colors relative top-[1px] outline-none",
                            activeTab === tab.id
                                ? "border-brand-500 text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground/80",
                            tab.disabled && "opacity-50 cursor-not-allowed hover:text-muted-foreground"
                        )}
                        type="button"
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {renderContent && (
                <div className="flex-1 w-full">
                    {tabs.map((tab) => {
                        if (tab.id !== activeTab) return null;
                        return (
                            <div key={tab.id} className="animate-in fade-in duration-300 slide-in-from-bottom-2 h-full">
                                {tab.content}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
