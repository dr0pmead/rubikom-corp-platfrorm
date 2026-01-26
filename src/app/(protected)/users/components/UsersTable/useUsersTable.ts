import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TableSortState } from "@gravity-ui/uikit";
import { apiJson } from "@/lib/api/http";
import { useAuthStore } from "@/lib/auth/store";
import type { UserListItem, UsersListResponse } from "./types";

type UsersTableSortKey = "user" | "status" | "created";

function safeLower(value: unknown): string {
  return String(value ?? "").toLowerCase();
}

function statusKey(user: UserListItem): string {
  if (user.isBlocked) return "blocked";
  if (user.isActive) return "active";
  return safeLower(user.status);
}

function matchesQuery(user: UserListItem, query: string): boolean {
  if (!query) return true;
  const haystack = [user.userId, user.lastName, user.firstName, user.middleName ?? "", user.login, user.email]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function sortUsers(items: UserListItem[], sortState: TableSortState): UserListItem[] {
  const sort = sortState?.[0];
  if (!sort?.column) return items;
  const column = sort.column as UsersTableSortKey;
  const order = sort.order === "asc" ? 1 : -1;

  const get = (u: UserListItem): string => {
    switch (column) {
      case "user":
        return safeLower(`${u.lastName} ${u.firstName} ${u.middleName ?? ""} ${u.login} ${u.email}`);
      case "status":
        return statusKey(u);
      case "created":
        return safeLower(u.createdAt ?? "");
      default:
        return "";
    }
  };

  return [...items].sort((a, b) => {
    const av = get(a);
    const bv = get(b);
    if (av === bv) return 0;
    return av > bv ? order : -order;
  });
}

function getErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  return null;
}

export function useUsersTable(query: string, statusFilter: string, reloadToken: number) {
  const loaded = useAuthStore((s) => s.loaded);
  const userId = useAuthStore((s) => s.userId);

  const [raw, setRaw] = useState<UserListItem[]>([]);
  const [serverTotal, setServerTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortState, setSortState] = useState<TableSortState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const abortRef = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    if (!loaded) {
      abortRef.current?.abort();
      setIsLoading(true);
      setError(null);
      return;
    }

    if (!userId) {
      abortRef.current?.abort();
      setIsLoading(false);
      setError("Сессия не инициализирована. Обновите страницу или войдите заново.");
      setRaw([]);
      setServerTotal(0);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);

    try {
      const q = query.trim();
      const qs = new URLSearchParams();
      qs.set("pageNumber", String(page));
      qs.set("pageSize", String(pageSize));
      if (q) qs.set("q", q);

      const sort = sortState?.[0];
      if (sort?.column) {
        qs.set("sortField", sort.column);
        qs.set("sortOrder", sort.order);
      }

      const res = await apiJson<UsersListResponse>(`/api/users?${qs.toString()}`, {
        method: "GET",
        signal: controller.signal,
      });

      setRaw(res.items ?? []);
      setServerTotal(res.totalCount ?? 0);
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setError(getErrorMessage(e) || "Не удалось загрузить пользователей");
      setRaw([]);
      setServerTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [loaded, userId, page, pageSize, query, sortState]);

  useEffect(() => {
    void reload();
    return () => abortRef.current?.abort();
  }, [reload]);

  useEffect(() => {
    if (reloadToken <= 0) return;
    void reload();
  }, [reloadToken, reload]);

  const filtered = useMemo(() => {
    let result = raw;

    if (query) {
      result = result.filter((u) => matchesQuery(u, query));
    }

    if (statusFilter && statusFilter !== "all") {
      const sf = safeLower(statusFilter);
      if (sf === "blocked") result = result.filter((u) => u.isBlocked);
      else if (sf === "active") result = result.filter((u) => u.isActive && !u.isBlocked);
      else result = result.filter((u) => statusKey(u) === sf);
    }

    return result;
  }, [raw, query, statusFilter]);

  const sorted = useMemo(() => sortUsers(filtered, sortState), [filtered, sortState]);

  useEffect(() => {
    setPage(1);
  }, [query, pageSize, sortState, statusFilter]);

  return {
    data: sorted,
    total: serverTotal,
    isLoading,
    error,
    reload,
    selectedIds,
    setSelectedIds,
    sortState,
    setSortState,
    page,
    setPage,
    pageSize,
    setPageSize,
  };
}

