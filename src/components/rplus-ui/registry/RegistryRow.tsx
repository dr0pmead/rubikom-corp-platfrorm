"use client";

import { cn } from "@/lib/utils";
import type { RegistryColumn, RegistryRowModel, RegistryCell } from "./types";
import { EntityActions } from "../EntityActions";

import { Switch } from "@gravity-ui/uikit";

function RegistryCellView({ cell }: { cell: RegistryCell }) {
  if (cell.type === "title") {
    return (
      <div className="flex flex-col">
        <div className="text-[14px] font-semibold text-foreground">{cell.title}</div>
        {cell.description ? (
          <div className="text-[12px] text-foreground/45">{cell.description}</div>
        ) : null}
      </div>
    );
  }

  if (cell.type === "secret") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 group/secret cursor-pointer w-fit",
          cell.align === "right" && "ml-auto"
        )}
        onClick={(e) => {
          e.stopPropagation();
          navigator.clipboard.writeText(cell.value);
        }}
        title="Copy API Key"
      >
        <span className="font-mono text-[11px] text-foreground/40 mt-[2px] tracking-widest hover:text-foreground transition-colors">
          {cell.value.length > 10
            ? `${cell.value.substring(0, 3)}*****${cell.value.substring(cell.value.length - 4)}`
            : "••••••••••••••"}
        </span>
      </div>
    );
  }

  if (cell.type === "switch") {
    return (
      <div
        className={cn(
          "flex",
          cell.align === "right" ? "justify-end" : cell.align === "center" ? "justify-center" : "justify-start"
        )}
        // Prevent row click when clicking toggle
        onClick={(e) => e.stopPropagation()}
      >
        <Switch className="commercial-switch" checked={cell.checked} onUpdate={cell.onCheckedChange} />
      </div>
    );
  }

  if (cell.type === "badge") {
    const toneMap = {
      default: "bg-muted text-muted-foreground",
      neutral: "bg-muted text-muted-foreground",
      success: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
      warning: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
      danger: "bg-red-500/15 text-red-600 dark:text-red-400",
      info: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    };
    return (
      <div
        className={cn(
          "flex",
          cell.align === "right" ? "justify-end" : cell.align === "center" ? "justify-center" : "justify-start"
        )}
      >
        <span className={cn("px-2 py-0.5 rounded-[6px] text-[11px] font-medium border border-transparent", toneMap[cell.tone ?? "default"])}>
          {cell.text}
        </span>
      </div>
    );
  }

  if (cell.type === "badge-list") {
    const toneMap = {
      default: "bg-muted text-muted-foreground",
      neutral: "bg-muted text-muted-foreground",
      success: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
      warning: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
      danger: "bg-red-500/15 text-red-600 dark:text-red-400",
      info: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    };
    return (
      <div
        className={cn(
          "flex flex-wrap gap-1.5",
          cell.align === "right" ? "justify-end" : cell.align === "center" ? "justify-center" : "justify-start"
        )}
      >
        {cell.badges.map((badge, i) => (
          <span key={i} className={cn("px-2 py-0.5 rounded-[6px] text-[11px] font-medium border border-transparent", toneMap[badge.tone ?? "default"])}>
            {badge.text}
          </span>
        ))}
      </div>
    );
  }

  if (cell.type === "custom") {
    return (
      <div
        className={cn(
          "flex w-full h-full items-center",
          cell.align === "right" ? "justify-end" : cell.align === "center" ? "justify-center" : "justify-start"
        )}
      >
        {cell.content}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "text-[13px] font-medium transition-colors",
        cell.tone === "muted" && "text-muted-foreground",
        cell.tone === "positive" && "text-emerald-500",
        cell.tone === "warning" && "text-orange-500",
        cell.tone === "danger" && "text-red-500",
        // Default text color for no-tone or other tones
        !cell.tone && "text-[#09090b] dark:text-foreground",
        cell.align === "right" && "text-right"
      )}
    >
      {cell.text}
    </div>
  );
}

interface RegistryRowProps {
  columns: RegistryColumn[];
  row: RegistryRowModel;
  index: number;
}

import { motion } from "framer-motion";
import { RPLUS_MOTION_SPRING } from "../motion";

export function RegistryRow({ columns, row, index }: RegistryRowProps) {
  const template = columns.map((col) => col.width ?? "1fr").join(" ");

  return (
    <motion.div
      layout // Smooth reorder animation
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={RPLUS_MOTION_SPRING}
      className={cn(
        "group grid items-center gap-3 px-8 h-12 text-[13px] text-foreground/70 cursor-pointer relative",
        "transition-colors duration-200",
        index % 2 === 1 ? "bg-muted/20 hover:bg-muted/40" : "bg-transparent hover:bg-muted/20"
      )}
      style={{ gridTemplateColumns: template }}
      onClick={() => row.onOpen?.()}
      role={row.onOpen ? "button" : undefined}
    >
      {row.cells.map((cell, index) => (
        <RegistryCellView key={`${row.id}-${index}`} cell={cell} />
      ))}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 z-10">
        {/* Actions need z-index to stay clickable above row click */}
        {row.actions ? <EntityActions {...row.actions} /> : null}
      </div>
    </motion.div>
  );
}
