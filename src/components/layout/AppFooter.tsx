"use client";

import { Button } from "@/components/rplus-ui/Button";
import { Icon } from "@gravity-ui/uikit";
import { LifeRing } from "@gravity-ui/icons";
import { cn } from "@/lib/utils";

import { CSSProperties } from "react";

export function AppFooter({ className, style }: { className?: string; style?: CSSProperties }) {
    const year = new Date().getFullYear();

    return (
        <footer
            className={cn("flex-none flex items-center justify-between px-6 py-3 text-[11px] text-muted-foreground/60 select-none", className)}
            style={style}
        >
            <div className="flex items-center gap-1">
                <span>© «Рубиком. Корпоративный портал»</span>
                <span>{year}</span>
            </div>

            <div className="flex items-center gap-4">
                <Button
                    view="flat"
                    size="xs"
                    className="h-auto p-0 text-[11px] font-normal text-muted-foreground/60 hover:text-foreground gap-1.5 hover:bg-transparent [&:hover]:bg-transparent"
                    style={{ backgroundColor: "transparent" }}
                >
                    <Icon data={LifeRing} size={12} />
                    <span>Поддержка</span>
                </Button>
            </div>
        </footer>
    );
}
