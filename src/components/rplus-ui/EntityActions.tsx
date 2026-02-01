"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/rplus-ui/Button";
import { Icon } from "@gravity-ui/uikit";
import { motion } from "framer-motion";
import { RPLUS_MOTION_SPRING } from "./motion";
import type { EntityActionsProps, EntityActionItem } from "./registry/types";

// Actions Component
function ActionButton({ item, className, isPrimary }: { item: EntityActionItem; className?: string; isPrimary?: boolean }) {
  const isDanger = item.tone === "danger";

  // If icon is present, render as an Icon Button
  if (item.icon) {
    return (
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        transition={RPLUS_MOTION_SPRING}
      >
        <Button
          type="button"
          view="flat" // Use flat base, we apply custom BG
          size="l"
          className={cn(
            "h-[28px] w-[28px] p-0 flex items-center justify-center transition-colors !rounded-[8px]",
            // Using simple class for specificity override
            "light-action-btn",
            item.tone === "danger"
              ? "!text-red-500 hover:!text-red-600 dark:!text-red-400 dark:hover:!text-red-300"
              : "force-black-icon", // Use nuclear option for icons
            className
          )}
          onClick={(event) => {
            event.stopPropagation();
            item.onClick();
          }}
          title={item.label}
        >
          <Icon data={item.icon} size={14} />
        </Button>
      </motion.div>
    );
  }

  return (
    <Button
      type="button"
      view={isPrimary ? "action" : "flat"}
      size="s"
      className={cn(
        "px-3 text-[12px] font-medium transition-colors",
        isPrimary ? "h-[28px]" : "h-[28px] bg-transparent text-foreground/70 hover:bg-white/5",
        isDanger && isPrimary && "bg-[#ef4444] hover:bg-[#dc2626] text-white border-0",
        className
      )}
      onClick={(event) => {
        event.stopPropagation();
        item.onClick();
      }}
    >
      {item.label}
    </Button>
  );
}

export function EntityActions({ primary, secondary = [] }: EntityActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      {/* Render secondary first if needed, or mix them. Usually Actions are right aligned. */}
      {/* If Primary exists, render it. */}
      {primary && <ActionButton item={primary} isPrimary className="" />}

      {secondary.map((item) => (
        <ActionButton
          key={item.label}
          item={item}
          // Always visible, no hover complexity
          className=""
        />
      ))}
    </div>
  );
}
