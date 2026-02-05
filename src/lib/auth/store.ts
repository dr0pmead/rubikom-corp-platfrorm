import { useSyncExternalStore } from "react";

export interface AuthState {
  loaded: boolean;
  userId: string;
  tenantId: string;
  permissions: string[];
}

let state: AuthState = {
  loaded: false,
  userId: "",
  tenantId: "",
  permissions: [],
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function setState(partial: Partial<AuthState>) {
  state = { ...state, ...partial };
  emit();
}

export function setMe(payload: { userId: string; tenantId: string; permissions: string[] }) {
  setState({ loaded: true, ...payload });
}

export function clearAuth() {
  setState({ loaded: true, userId: "", tenantId: "", permissions: [] });
}

export function markLoaded() {
  setState({ loaded: true });
}

export function getAuthState() {
  return state;
}

export function useAuthStore<T>(selector: (s: AuthState) => T): T {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => selector(state),
    () => selector(state),
  );
}


