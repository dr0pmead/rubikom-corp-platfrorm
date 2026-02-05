import { toastStore, createToastId, type ToastRecord } from "@/lib/toast-store";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  description?: string;
  duration?: number;
  id?: string;
  action?: ToastAction;
  cancel?: ToastAction;
}

const upsertToast = (
  type: ToastRecord["type"],
  title: string,
  options?: ToastOptions,
) => {
  const id = options?.id ?? createToastId();
  const now = Date.now();

  toastStore.upsert({
    id,
    type,
    title,
    description: options?.description,
    duration: options?.duration,
    action: options?.action,
    cancel: options?.cancel,
    createdAt: now,
    updatedAt: now,
    state: "visible",
  });

  return id;
};

export const toast = {
  success: (title: string, options?: ToastOptions) => upsertToast("success", title, options),
  error: (title: string, options?: ToastOptions) => upsertToast("error", title, options),
  warning: (title: string, options?: ToastOptions) => upsertToast("warning", title, options),
  info: (title: string, options?: ToastOptions) => upsertToast("info", title, options),
  message: (title: string, options?: ToastOptions) => upsertToast("default", title, options),
  loading: (title = "Загрузка...", options?: ToastOptions) =>
    upsertToast("loading", title, { ...options, duration: undefined }),
  dismiss: (id?: string) => toastStore.dismiss(id),
};

export type ToastType = ToastRecord["type"];