export type ToastState = "visible" | "exiting";

export interface ToastRecord {
  id: string;
  type: "success" | "error" | "warning" | "info" | "default" | "loading";
  title: string;
  description?: string;
  duration?: number;
  action?: { label: string; onClick: () => void };
  cancel?: { label: string; onClick: () => void };
  createdAt: number;
  updatedAt: number;
  state: ToastState;
}

type Listener = (toasts: ToastRecord[]) => void;

let toasts: ToastRecord[] = [];
const listeners = new Set<Listener>();

const notify = () => {
  listeners.forEach((listener) => listener(toasts));
};

export const toastStore = {
  getSnapshot: () => toasts,
  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  upsert: (toast: ToastRecord) => {
    const index = toasts.findIndex((item) => item.id === toast.id);
    if (index >= 0) {
      const prev = toasts[index];
      const next = [...toasts];
      next[index] = {
        ...prev,
        ...toast,
        createdAt: prev.createdAt,
        state: "visible",
        updatedAt: Date.now(),
      };
      toasts = next;
    } else {
      toasts = [...toasts, toast];
    }
    notify();
  },
  dismiss: (id?: string) => {
    if (!id) {
      toasts = toasts.map((item) => ({ ...item, state: "exiting" }));
      notify();
      return;
    }

    const index = toasts.findIndex((item) => item.id === id);
    if (index < 0) return;
    const item = toasts[index];
    if (item.state === "exiting") return;
    const next = [...toasts];
    next[index] = { ...item, state: "exiting", updatedAt: Date.now() };
    toasts = next;
    notify();
  },
  remove: (id: string) => {
    toasts = toasts.filter((item) => item.id !== id);
    notify();
  },
  clear: () => {
    toasts = [];
    notify();
  },
};

export const createToastId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};
