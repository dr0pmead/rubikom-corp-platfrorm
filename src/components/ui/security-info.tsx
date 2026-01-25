"use client";

import * as React from "react";
import { ShieldCheck, Lock, Cpu } from "lucide-react";

/**
 * SecurityBadge: Displays encryption methods and the RPlus Security Layer title.
 * Compact version for placement directly under the form.
 */
export function SecurityBadge() {
    const methods = [
        { label: "Argon2id", icon: Cpu },
        { label: "RSA-4096", icon: Lock },
        { label: "SHA-256", icon: ShieldCheck },
        { label: "HMAC", icon: Lock },
    ];

    return (
        <div className="flex flex-col items-center gap-2 py-1 select-none pointer-events-none">
            {/* Compact Methods Grid */}
            <div className="flex items-center gap-4">
                {methods.map((method, idx) => (
                    <div key={idx} className="flex items-center gap-1 opacity-15">
                        <method.icon className="h-2.5 w-2.5 text-foreground" />
                        <span className="text-[7px] font-bold text-foreground lowercase tracking-tight">
                            {method.label}
                        </span>
                    </div>
                ))}
            </div>

            {/* Tight Badge */}
            <div className="flex flex-col items-center gap-0 opacity-10">
                <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-2.5 w-2.5" />
                    <span className="text-[9px] uppercase font-black tracking-[0.2em] leading-none">RPlus Security Layer</span>
                </div>
            </div>
        </div>
    );
}

/**
 * PlatformInfo: Displays framework branding for the footer.
 * Replaces the previous connection indicator.
 */
export function PlatformInfo() {
    return (
        <div className="flex flex-col items-center gap-1.5 pointer-events-none">
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-foreground/[0.03] border border-foreground/[0.04] backdrop-blur-md opacity-20">
                <span className="text-[9px] font-black text-foreground uppercase tracking-widest">
                    RPlus Framework / Enterprise Node
                </span>
            </div>
            <div className="flex items-center gap-1.5 opacity-5">
                <span className="text-[7px] uppercase font-bold tracking-[0.4em]">Distributed via RPlus Core</span>
            </div>
        </div>
    );
}
