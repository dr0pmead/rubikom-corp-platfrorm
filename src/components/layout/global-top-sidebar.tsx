import { useEffect, useState } from "react";
import { Icon } from "@gravity-ui/uikit";
import { Magnifier, Bell, Moon, Sun, Person } from "@gravity-ui/icons";
import { Input } from "@/components/rplus-ui/Input";
import { Button } from "@/components/rplus-ui/Button";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Intl Date Formatter for consistent, localized time
const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});

export function GlobalTopSidebar() {
  // Hydration-safe time styling
  const [time, setTime] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTime(timeFormatter.format(new Date()));
    const interval = setInterval(() => {
      setTime(timeFormatter.format(new Date()));
    }, 1000); // Update every second to sync minute changes accurately
    return () => clearInterval(interval);
  }, []);

  // Avoid hydration mismatch by waiting for mount
  if (!mounted) return <div className="h-[64px]" />;

  const isDark = theme === "dark";

  return (
    <div className="flex h-full items-center justify-between gap-6 px-6">
      <div className="flex flex-1 items-center">
        <div className="w-full max-w-[520px]">
          <Input
            size="l"
            placeholder="Поиск по системе"
            leftContent={<Icon data={Magnifier} size={16} className="text-foreground/45" />}
            className="[--rplus-input-bg-base:#F4F4F5] [--rplus-input-bg-hover:#E4E4E7] dark:[--rplus-input-bg-base:#3f3f46] dark:[--rplus-input-bg-hover:#52525b]"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {time && (
          <div className="text-[14px] font-medium text-foreground/70 tabular-nums tracking-wide mr-2">
            {time}
          </div>
        )}

        {/* Notifications Button */}
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
          <Button
            view="flat"
            size="l"
            className={cn(
              "h-[36px] w-[36px] p-0 flex items-center justify-center !rounded-[10px]",
              "light-action-btn", // Use consistent style from EntityActions
              "force-black-icon"
            )}
            title="Уведомления"
          >
            <Icon data={Bell} size={18} />
          </Button>
        </motion.div>

        {/* Theme Toggle Button */}
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
          <Button
            view="flat"
            size="l"
            className={cn(
              "h-[36px] w-[36px] p-0 flex items-center justify-center !rounded-[10px]",
              "light-action-btn",
              "force-black-icon" // Force black icon
            )}
            onClick={() => setTheme(isDark ? "light" : "dark")}
            title={isDark ? "Светлая тема" : "Темная тема"}
          >
            <Icon data={isDark ? Sun : Moon} size={18} />
          </Button>
        </motion.div>

        {/* Profile (Simplified for now, just static) */}
        <div className="flex items-center gap-3 pl-2">
          <div className="flex items-center justify-center h-[32px] w-[32px] rounded-full bg-zinc-100 dark:bg-zinc-800 text-foreground">
            <Icon data={Person} size={16} />
          </div>
          <div className="text-[13px] font-medium text-foreground">Админ</div>
        </div>
      </div>
    </div>
  );
}
