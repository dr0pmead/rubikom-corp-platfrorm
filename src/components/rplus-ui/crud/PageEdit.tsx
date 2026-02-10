"use client";

import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@gravity-ui/uikit";
import { TrashBin } from "@gravity-ui/icons";
import { PageDetail } from "@/components/rplus-ui/PageDetail";
import { Button } from "@/components/rplus-ui/Button";
import { useTranslation } from "@/components/providers/i18n-provider";

interface PageEditProps {
  title: string;
  backUrl: string;
  breadcrumbs?: { text: string; action?: () => void; current?: boolean }[];
  onSave?: () => void;
  isSaving?: boolean;
  isSaveDisabled?: boolean;
  isLoading?: boolean;
  onDelete?: () => void;
  isDeleting?: boolean;
  children: ReactNode;
  actions?: ReactNode; // Extra actions (like settings dropdown, etc)
  saveLabel?: string;
}

export function PageEdit({
  title,
  backUrl,
  breadcrumbs,
  onSave,
  isSaving,
  isSaveDisabled,
  isLoading,
  onDelete,
  isDeleting,
  children,
  actions,
  saveLabel,
}: PageEditProps) {
  const router = useRouter();
  const { text } = useTranslation();

  return (
    <PageDetail
      title={title}
      onBack={() => router.push(backUrl)}
      variant="transparent"
      isLoading={isLoading}
      breadcrumbs={breadcrumbs}
      actions={
        <div className="flex items-center gap-2">
          {actions}
          {onDelete && (
            <Button
              size="l"
              view="normal"
              onClick={onDelete}
              disabled={isDeleting || isSaving}
            >
              <Icon data={TrashBin} size={16} />
            </Button>
          )}
          {onSave && (
            <Button size="l" view="action" onClick={onSave} disabled={isSaving || isSaveDisabled}>
              {saveLabel ?? text("common", "save")}
            </Button>
          )}
        </div>
      }
    >
      <div className="w-full flex flex-col min-h-full pb-12">
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          {children}
        </div>
      </div>
    </PageDetail>
  );
}

