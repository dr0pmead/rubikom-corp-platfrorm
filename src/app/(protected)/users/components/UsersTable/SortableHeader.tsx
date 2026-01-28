"use client";

import React from "react";
import { ArrowUp, ArrowDown } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";
import { motion } from "framer-motion";

export interface SortableHeaderProps {
    label: string;
    activeOrder?: "asc" | "desc";
    onClick?: () => void;
    className?: string; // Allow custom class for flexibility
}

export function SortableHeader({ label, activeOrder, onClick, className }: SortableHeaderProps) {
    const [isHovered, setIsHovered] = React.useState(false);

    return (
        <div
            className={`flex items-center gap-2 group cursor-pointer select-none ${className || ""}`}
            onClick={(e) => {
                e.stopPropagation();
                onClick?.();
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <span>{label}</span>

            {/* Container 20px height (2 icons stack) */}
            <div className="relative w-[10px] h-[20px]">
                {/* Up Arrow */}
                <motion.div
                    className="absolute left-0"
                    initial={false}
                    animate={{
                        y: isHovered ? 0 : (activeOrder === "asc" ? 5 : 0),
                        opacity: isHovered ? 1 : (activeOrder === "asc" ? 1 : 0),
                    }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                    <Icon
                        data={ArrowUp}
                        size={10}
                        className={`transition-colors duration-200 ${activeOrder === "asc" ? "text-primary" : "text-muted-foreground/60"}`}
                    />
                </motion.div>

                {/* Down Arrow */}
                <motion.div
                    className="absolute left-0"
                    initial={false}
                    animate={{
                        y: isHovered ? 10 : (activeOrder === "desc" ? 5 : 10),
                        opacity: isHovered ? 1 : (activeOrder === "desc" ? 1 : 0),
                    }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                    <Icon
                        data={ArrowDown}
                        size={10}
                        className={`transition-colors duration-200 ${activeOrder === "desc" ? "text-primary" : "text-muted-foreground/60"}`}
                    />
                </motion.div>
            </div>
        </div>
    );
}
