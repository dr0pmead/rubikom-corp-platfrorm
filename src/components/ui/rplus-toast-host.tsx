"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "@/lib/toast";
import { toastStore, type ToastRecord } from "@/lib/toast-store";
import { RPlusToast } from "@/components/ui/rplus-toast";

const DEFAULT_DURATION = 3800;

export function useToastStore() {
  return useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot);
}

export function RPlusToastHost() {
  const toasts = useToastStore();
  const timers = useRef<Map<string, number>>(new Map());
  const lastUpdate = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const currentIds = new Set<string>();
    toasts.forEach((toastItem) => {
      currentIds.add(toastItem.id);

      if (toastItem.state === "exiting") {
        const timeout = timers.current.get(toastItem.id);
        if (timeout) {
          window.clearTimeout(timeout);
          timers.current.delete(toastItem.id);
        }
        return;
      }

      const duration = toastItem.duration ?? (toastItem.type === "loading" ? undefined : DEFAULT_DURATION);
      if (!duration || duration <= 0) return;

      const prevUpdate = lastUpdate.current.get(toastItem.id);
      if (prevUpdate === toastItem.updatedAt && timers.current.has(toastItem.id)) return;

      const existing = timers.current.get(toastItem.id);
      if (existing) {
        window.clearTimeout(existing);
        timers.current.delete(toastItem.id);
      }

      const timeoutId = window.setTimeout(() => {
        toast.dismiss(toastItem.id);
      }, duration);

      timers.current.set(toastItem.id, timeoutId);
      lastUpdate.current.set(toastItem.id, toastItem.updatedAt);
    });

    timers.current.forEach((timeout, id) => {
      if (!currentIds.has(id)) {
        window.clearTimeout(timeout);
        timers.current.delete(id);
        lastUpdate.current.delete(id);
      }
    });
  }, [toasts]);

  const stack = useMemo(() => {
    const ordered = [...toasts].sort((a, b) => a.createdAt - b.createdAt);
    return ordered.slice(-5);
  }, [toasts]);

  if (!stack.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[70] flex flex-col items-end gap-2 pointer-events-none">
      <AnimatePresence>
        {stack.map((item) => {
          const duration = item.duration ?? (item.type === "loading" ? undefined : DEFAULT_DURATION);
          const transition =
            item.state === "exiting"
              ? { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }
              : {
                type: "spring" as const,
                stiffness: 190,
                damping: 22,
                mass: 0.95,
                opacity: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
                scale: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
              };
          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={item.state === "exiting"
                ? { opacity: 0, y: 8, scale: 0.985 }
                : { opacity: 1, y: 0, scale: 1 }}
              transition={transition}
              className="pointer-events-auto"
              onAnimationComplete={() => {
                if (item.state === "exiting") {
                  toastStore.remove(item.id);
                }
              }}
            >
              <RPlusToast
                id={item.id}
                type={item.type}
                title={item.title}
                description={item.description}
                action={item.action}
                cancel={item.cancel}
                durationMs={duration}
                state={item.state}
                onClose={() => toast.dismiss(item.id)}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
