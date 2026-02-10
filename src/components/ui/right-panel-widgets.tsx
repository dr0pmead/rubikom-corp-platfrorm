"use client";

import { Icon } from '@gravity-ui/uikit';
import { Persons, Gift } from '@gravity-ui/icons';
import { motion } from 'framer-motion';

interface OnlineEmployee {
    name: string;
    initials: string;
    avatar?: string;
}

interface OnlineEmployeesProps {
    employees: OnlineEmployee[];
    totalCount: number;
}

export function OnlineEmployees({ employees, totalCount }: OnlineEmployeesProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut", delay: 0.1 }}
            className="bg-card rounded-[24px] p-6 hover:shadow-lg transition-all duration-300"
            style={{
                boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.05)',
            }}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-[12px] bg-foreground/[0.08] flex items-center justify-center">
                        <Icon data={Persons} size={18} className="text-foreground/70" />
                    </div>
                    <div>
                        <h3 className="text-[14px] font-semibold text-foreground">Сотрудники онлайн</h3>
                        <p className="text-[13px] text-foreground/60 font-semibold">{totalCount} человек</p>
                    </div>
                </div>
            </div>

            {/* Avatars */}
            <div className="flex items-center -space-x-2.5">
                {employees.slice(0, 5).map((employee, index) => (
                    <div
                        key={index}
                        className="w-9 h-9 rounded-full bg-foreground/[0.08] border-2 border-card flex items-center justify-center hover:z-10 transition-all cursor-pointer hover:scale-110"
                        title={employee.name}
                    >
                        <span className="text-[11px] font-bold text-foreground/70">{employee.initials}</span>
                    </div>
                ))}
                {totalCount > 5 && (
                    <div className="w-9 h-9 rounded-full bg-foreground/[0.06] border-2 border-card flex items-center justify-center">
                        <span className="text-[11px] font-bold text-foreground">+{totalCount - 5}</span>
                    </div>
                )}
            </div>
        </motion.div>
    );
}

interface Birthday {
    name: string;
    initials: string;
    date: string;
    avatar?: string;
}

interface BirthdaysProps {
    birthdays: Birthday[];
}

export function Birthdays({ birthdays }: BirthdaysProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut", delay: 0.15 }}
            className="bg-card rounded-[24px] p-6 hover:shadow-lg transition-all duration-300"
            style={{
                boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.05)',
            }}
        >
            {/* Header */}
            <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-[12px] bg-foreground/[0.08] flex items-center justify-center">
                    <Icon data={Gift} size={18} className="text-foreground/70" />
                </div>
                <h3 className="text-[14px] font-semibold text-foreground">Дни рождения</h3>
            </div>

            {/* Birthday List */}
            <div className="space-y-3.5">
                {birthdays.map((birthday, index) => (
                    <div key={index} className="flex items-center gap-3">
                        <div className="flex-shrink-0 w-9 h-9 rounded-[12px] bg-foreground/[0.08] flex items-center justify-center">
                            <span className="text-[11px] font-bold text-foreground/70">{birthday.initials}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">{birthday.name}</p>
                            <p className="text-[12px] text-foreground/60 font-medium">{birthday.date}</p>
                        </div>
                    </div>
                ))}
            </div>
        </motion.div>
    );
}
