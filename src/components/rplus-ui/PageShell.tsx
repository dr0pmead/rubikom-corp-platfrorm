// ... (imports remain same) Note: I need the full content to replace correctly or target specific blocks.
// I will rewrite the whole file for safety as the changes are interspersed.
import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/rplus-ui/Button";
import { Icon } from "@gravity-ui/uikit";
import { ArrowLeft } from "@gravity-ui/icons";

interface PageShellProps {
  title?: string;
  badge?: ReactNode; // Optional status badge next to title
  actions?: ReactNode; // Top right buttons
  search?: ReactNode; // Search bar in the header
  toolbar?: ReactNode; // Filters/Tabs row below header
  children: ReactNode;
  className?: string;
  noPadding?: boolean; // For full-canvas tools
  breadcrumbs?: ReactNode;
  onBack?: () => void;
  variant?: "card" | "transparent"; // Defaults to "card" unless noPadding is true
}

export function PageShell({
  title,
  description, // Added description back as per Users Page reference
  badge,
  actions,
  search,
  toolbar,
  children,
  className,
  noPadding,
  breadcrumbs,
  onBack,
  variant = "card",
}: PageShellProps & { description?: string }) {
  const isCard = variant === "card" && !noPadding;

  return (
    <div
      className={cn(
        "flex-1 w-full flex flex-col gap-6 min-h-0",
        !noPadding && "pt-6 px-6 pb-0",
        className
      )}
      style={!noPadding ? { paddingRight: "calc(32px + var(--right-rail-width, 0px))" } : undefined}
    >
      {(title || actions || search || toolbar || breadcrumbs || onBack) && (
        <div className="flex-none flex flex-col gap-4">
          {/* Row 1: Breadcrumbs */}
          {breadcrumbs && (
            <div className="flex items-center gap-2 px-1">
              {breadcrumbs}
            </div>
          )}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 min-h-[40px]">
            {/* Left: Back Button + Title & Description & Search */}
            <div className="flex items-center gap-6">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  {/* Row 2: Back Button + Title */}
                  {onBack && (
                    <Button
                      view="flat"
                      size="l"
                      className={cn(
                        "h-[32px] w-[32px] p-0 flex items-center justify-center -ml-2 text-muted-foreground hover:text-foreground",
                      )}
                      onClick={onBack}
                      title="Назад"
                    >
                      <Icon data={ArrowLeft} size={20} />
                    </Button>
                  )}

                  {title && (
                    <h1 className="text-3xl font-bold text-foreground tracking-tight leading-none">
                      {title}
                    </h1>
                  )}
                  {badge}
                </div>
                {description && (
                  <p className="text-sm text-muted-foreground max-w-[480px]">
                    {description}
                  </p>
                )}
              </div>

              {/* Search Slot */}
              {search && (
                <div className="w-[320px]">
                  {search}
                </div>
              )}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-3">
              {actions}
            </div>
          </div>

          {/* 2. Toolbar Row - Filters / Controls */}
          {toolbar ? (
            <div className="flex flex-wrap items-center gap-3">
              {toolbar}
            </div>
          ) : null}
        </div>
      )}

      {/* 2. Main Content Area - Rounded container matching Users Page */}
      <div className={cn(
        "flex-1 overflow-hidden flex flex-col min-h-0", // Context for scroll
        isCard ? "rounded-2xl border border-border/40 bg-surface shadow-sm" : ""
      )}>
        {/* Scrollable Inner Area */}
        <div className={cn("flex-1 p-0 flex flex-col h-full", isCard && "p-0")}>
          {children}
        </div>
      </div>
    </div>
  );
}

