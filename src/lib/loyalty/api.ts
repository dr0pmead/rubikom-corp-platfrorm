import { apiJson } from "@/lib/api/http";

export interface LoyaltyProfileResponse {
  userId: string;
  pointsBalance: number;
  levelId?: string | null;
  level?: string | null;
  discount?: number | null;
  motivationDiscount?: number | null;
  totalDiscount?: number | null;
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LoyaltyTransaction {
  id: string;
  operationId: string;
  userId: string;
  amount: number;
  amountAfter?: number;
  source: string;
  sourceType?: string;
  sourceCategory?: string;
  description?: string;
  createdAt: string;
}

export interface LoyaltyTransactionsResponse {
  transactions: LoyaltyTransaction[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MonthlyPointsResponse {
  userId: string;
  year: number;
  month: number;
  totalPoints: number;
  transactionCount: number;
  success: boolean;
  error?: string;
}

export interface AccruePointsRequest {
  userId: string;
  amount: number;
  source?: string;
  description?: string;
  sourceType?: string;
  sourceCategory?: string;
}

export interface AccruePointsResponse {
  success: boolean;
  operationId?: string;
  balanceAfter?: number;
  status?: string;
  errorCode?: string;
  error?: string;
}

export async function getLoyaltyProfile(userId: string, signal?: AbortSignal): Promise<LoyaltyProfileResponse | null> {
  const data = await apiJson<LoyaltyProfileResponse>(`/api/loyalty/profiles/${encodeURIComponent(userId)}`, {
    method: "GET",
    signal,
  });
  if (!data?.userId) return null;
  return data;
}

/**
 * Get transactions for a user (requires isRoot for now via system endpoints)
 */
export async function getLoyaltyTransactions(
  userId: string,
  options?: { page?: number; pageSize?: number; year?: number; month?: number },
  signal?: AbortSignal
): Promise<LoyaltyTransactionsResponse> {
  const params = new URLSearchParams();
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.year) params.set("year", String(options.year));
  if (options?.month) params.set("month", String(options.month));

  const query = params.toString();
  const url = `/api/wallet/transactions/${encodeURIComponent(userId)}${query ? `?${query}` : ""}`;

  const data = await apiJson<LoyaltyTransactionsResponse>(url, { method: "GET", signal });
  return data ?? { transactions: [], total: 0, page: 1, pageSize: 20 };
}

/**
 * Get monthly aggregated points for a user
 */
export async function getMonthlyPoints(
  userId: string,
  year: number,
  month: number,
  signal?: AbortSignal
): Promise<MonthlyPointsResponse> {
  const url = `/api/loyalty/system/motivational/points/${encodeURIComponent(userId)}?year=${year}&month=${month}`;
  const data = await apiJson<MonthlyPointsResponse>(url, { method: "GET", signal });
  return data ?? { userId, year, month, totalPoints: 0, transactionCount: 0, success: false };
}

/**
 * Accrue test points to a user (isRoot only)
 */
export async function accruePoints(request: AccruePointsRequest, signal?: AbortSignal): Promise<AccruePointsResponse> {
  const data = await apiJson<AccruePointsResponse>("/api/loyalty/system/motivational/accrue", {
    method: "POST",
    body: JSON.stringify(request),
    signal,
  });
  return data ?? { success: false, error: "No response" };
}
