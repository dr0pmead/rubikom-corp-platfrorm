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

    const labelClass = "text-[11px] text-muted-foreground uppercase tracking-wider font-bold mb-1";
    const valueClass = "text-[13px] font-medium text-foreground";
    const sectionTitleClass = "text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4";

    return (
        <div className="px-1 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-6 border-b border-border/40">
                <div>
                    <h3 className="text-lg font-bold tracking-tight text-foreground">Карточка пользователя</h3>
                    <p className="text-[13px] text-muted-foreground mt-1">Основные данные учетной записи</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <section>
                    <div className={sectionTitleClass}>Личные данные</div>
                    <div className="space-y-4">
                        <div>
                            <div className={labelClass}>ФИО</div>
                            <div className="text-[15px] font-semibold text-foreground leading-tight">
                                {fullName || <span className="text-muted-foreground italic font-normal">не указано</span>}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <div className={labelClass}>Логин</div>
                                <div className="font-mono text-[13px]">{user.login || "—"}</div>
                            </div>
                            <div>
                                <div className={labelClass}>Email</div>
                                <div className={valueClass}>{user.email || "—"}</div>
                            </div>
                        </div>
                    </div>
                </section>

                <section>
                    <div className={sectionTitleClass}>Системная информация</div>
                    <div className="space-y-4">
                        <div>
                            <div className={labelClass}>Уникальный ID</div>
                            <div className="text-[11px] font-mono text-muted-foreground break-all">{user.userId}</div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <div className={labelClass}>Статус</div>
                                <div className={valueClass}>{user.status || "—"}</div>
                            </div>
                            <div>
                                <div className={labelClass}>Активность</div>
                                <div className="flex gap-2">
                                    {user.isActive ? (
                                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">ACTIVE</span>
                                    ) : (
                                        <span className="text-[10px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-md">INACTIVE</span>
                                    )}
                                    {user.isBlocked && (
                                        <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded-md border border-destructive/20">BLOCKED</span>
                                    )}
                                    {isTargetRoot && (
                                        <span className="text-[10px] font-bold text-purple-600 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">ROOT</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
