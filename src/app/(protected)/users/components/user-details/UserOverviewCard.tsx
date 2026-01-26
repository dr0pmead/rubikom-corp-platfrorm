"use client";

import React from "react";
import type { UserListItem } from "../UsersTable/types";
import { cn } from "@/lib/utils";

interface UserOverviewCardProps {
    user: UserListItem;
    isTargetRoot?: boolean;
}

export function UserOverviewCard({ user, isTargetRoot = false }: UserOverviewCardProps) {
    const fullName = [user.lastName, user.firstName, user.middleName].filter(Boolean).join(" ");

    return (
        <div className="rounded-[20px] border border-border/50 bg-surface shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between bg-card/10">
                <div>
                    <div className="text-[14px] font-semibold text-foreground">Карточка пользователя</div>
                    <div className="text-[12px] text-foreground/50">Основные данные учетной записи</div>
                </div>
            </div>

            <div className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <div>
                            <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold">ФИО</div>
                            <div className="text-[15px] font-semibold text-foreground mt-0.5 leading-tight">
                                {fullName || <span className="text-foreground/20 italic font-normal">не указано</span>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                            <div>
                                <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold">Логин</div>
                                <div className="mt-1">
                                    <span className="text-[13px] font-mono text-foreground/80 bg-muted/40 px-2 py-0.5 rounded-[6px]">
                                        {user.login || "—"}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold">Email</div>
                                <div className="mt-1 text-[14px] text-foreground/80 font-medium">{user.email || "—"}</div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold">Уникальный ID</div>
                            <div className="mt-1 text-[12px] font-mono text-foreground/40 break-all leading-none">{user.userId}</div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
                            <div className="col-span-1">
                                <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold mb-1.5">Статус</div>
                                <div className="text-[13px] text-foreground/80 font-semibold">{user.status || "—"}</div>
                            </div>
                            <div className="col-span-1">
                                <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold mb-1.5">ROOT</div>
                                <div className={cn(
                                    "text-[10px] px-2 py-0.5 rounded-full font-bold inline-block w-fit border",
                                    isTargetRoot
                                        ? "bg-primary/10 text-primary border-primary/20"
                                        : "bg-muted/50 text-foreground/30 border-transparent"
                                )}>
                                    {isTargetRoot ? "YES" : "NO"}
                                </div>
                            </div>
                            <div className="col-span-1">
                                <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold mb-1.5">Активен</div>
                                <div className={cn(
                                    "text-[10px] px-2 py-0.5 rounded-full font-bold inline-block w-fit border",
                                    user.isActive
                                        ? "bg-success/10 text-success border-success/20"
                                        : "bg-destructive/10 text-destructive border-destructive/20"
                                )}>
                                    {user.isActive ? "ACTIVE" : "INACTIVE"}
                                </div>
                            </div>
                            <div className="col-span-1">
                                <div className="text-[11px] text-foreground/40 uppercase tracking-widest font-bold mb-1.5">Блок</div>
                                <div className={cn(
                                    "text-[10px] px-2 py-0.5 rounded-full font-bold inline-block w-fit border",
                                    user.isBlocked
                                        ? "bg-destructive/10 text-destructive border-destructive/20"
                                        : "bg-success/10 text-success border-success/20"
                                )}>
                                    {user.isBlocked ? "BLOCKED" : "CLEAR"}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
