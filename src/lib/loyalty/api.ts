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
  /** Optional: backdate to specific year (for testing motivational system) */
  backdateYear?: number;
  /** Optional: backdate to specific month (for testing motivational system) */
  backdateMonth?: number;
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
  const url = `/api/loyalty/system/motivational/transactions/${encodeURIComponent(userId)}${query ? `?${query}` : ""}`;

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
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  return data ?? { success: false, error: "No response" };
}

// =====================
// Leaderboard API
// =====================

export interface LeaderboardEntry {
  userId: string;
  rank: number;
  points: number;
  rankDelta?: number | null;
}

export interface LeaderboardResponse {
  year: number;
  month?: number | null;
  period: "monthly" | "yearly";
  totalParticipants: number;
  entries: LeaderboardEntry[];
}

export interface UserRankResponse {
  userId: string;
  year: number;
  month?: number | null;
  period?: string;
  rank: number | null;
  points: number;
  totalParticipants?: number;
  message?: string;
}

export interface TestActivityRequest {
  userId: string;
  points: number;
  year?: number;
  month?: number;
}

export interface TestActivityResponse {
  success: boolean;
  userId: string;
  pointsAdded: number;
  year: number;
  month: number;
  newRank?: number;
  totalPoints: number;
}

export interface SnapshotResponse {
  success: boolean;
  year: number;
  month: number;
  snapshotsCreated: number;
  rewardsPending: number;
  error?: string;
}

export interface RecalculationResponse {
  success: boolean;
  skipped: boolean;
  totalUsers: number;
  updatedUsers: number;
  tiersHash?: string;
  error?: string;
  triggeredAt?: string;
}

/**
 * Get leaderboard top users
 */
export async function getLeaderboard(
  options?: { year?: number; month?: number; limit?: number },
  signal?: AbortSignal
): Promise<LeaderboardResponse> {
  const params = new URLSearchParams();
  if (options?.year) params.set("year", String(options.year));
  if (options?.month) params.set("month", String(options.month));
  if (options?.limit) params.set("limit", String(options.limit));

  const query = params.toString();
  const url = `/api/loyalty/leaderboard${query ? `?${query}` : ""}`;

  const data = await apiJson<LeaderboardResponse>(url, { method: "GET", signal });
  return data ?? { year: new Date().getFullYear(), period: "monthly", totalParticipants: 0, entries: [] };
}

/**
 * Get user's current rank
 */
export async function getUserRank(
  userId: string,
  options?: { year?: number; month?: number },
  signal?: AbortSignal
): Promise<UserRankResponse> {
  const params = new URLSearchParams();
  if (options?.year) params.set("year", String(options.year));
  if (options?.month) params.set("month", String(options.month));

  const query = params.toString();
  const url = `/api/loyalty/leaderboard/${encodeURIComponent(userId)}/rank${query ? `?${query}` : ""}`;

  const data = await apiJson<UserRankResponse>(url, { method: "GET", signal });
  return data ?? { userId, year: new Date().getFullYear(), rank: null, points: 0 };
}

/**
 * Test: Add activity points to a user
 */
export async function testActivity(request: TestActivityRequest, signal?: AbortSignal): Promise<TestActivityResponse> {
  const data = await apiJson<TestActivityResponse>("/api/loyalty/leaderboard/test-activity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  return data ?? { success: false, userId: request.userId, pointsAdded: 0, year: 0, month: 0, totalPoints: 0 };
}

/**
 * Test: Trigger monthly snapshot
 */
export async function triggerSnapshot(
  options?: { year?: number; month?: number },
  signal?: AbortSignal
): Promise<SnapshotResponse> {
  const params = new URLSearchParams();
  if (options?.year) params.set("year", String(options.year));
  if (options?.month) params.set("month", String(options.month));

  const query = params.toString();
  const url = `/api/loyalty/leaderboard/test-snapshot${query ? `?${query}` : ""}`;

  const data = await apiJson<SnapshotResponse>(url, { method: "POST", signal });
  return data ?? { success: false, year: 0, month: 0, snapshotsCreated: 0, rewardsPending: 0 };
}

/**
 * Trigger motivational tier recalculation
 */
export async function triggerRecalculation(
  options?: { force?: boolean; year?: number; month?: number },
  signal?: AbortSignal
): Promise<RecalculationResponse> {
  const params = new URLSearchParams();
  if (options?.force) params.set("force", "true");
  if (options?.year) params.set("year", String(options.year));
  if (options?.month) params.set("month", String(options.month));

  const query = params.toString();
  const url = `/api/loyalty/system/motivational/run${query ? `?${query}` : ""}`;

  const data = await apiJson<RecalculationResponse>(url, { method: "POST", signal });
  return data ?? { success: false, skipped: false, totalUsers: 0, updatedUsers: 0 };
}
