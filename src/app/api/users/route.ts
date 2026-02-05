import { NextRequest, NextResponse } from "next/server";

// Disable SSL verification for development
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const GATEWAY_API = "https://api.rubikom.kz/api";

interface UserListItem {
    userId: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    status: string;
    createdAt?: string | null;
    updatedAt?: string | null;
    login: string;
    email: string;
    isBlocked: boolean;
    isActive: boolean;
    phone?: string | null;
    position?: string | null;
    department?: string | null;
    birthDate?: string | null;
    hireDate?: string | null;
    gender?: string | null;
    iin?: string | null;
    organization?: string | null;
    division?: string | null;
    avatarId?: string | null;
    customFields?: Record<string, any>;
}

interface UsersListResponse {
    items: UserListItem[];
    totalCount: number;
    pageNumber: number;
    pageSize: number;
}

interface OrgUserProfile {
    userId: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    preferredName?: string | null;
    avatarId?: string | null;
    status?: string | null;
}

export async function GET(req: NextRequest) {
    try {
        // Get auth headers from request
        const authHeader = req.headers.get("authorization");
        const cookieHeader = req.headers.get("cookie");

        if (!authHeader && !cookieHeader) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        // Build headers for backend requests
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
        };
        if (authHeader) headers["Authorization"] = authHeader;
        if (cookieHeader) headers["Cookie"] = cookieHeader;

        // Extract query params
        const searchParams = req.nextUrl.searchParams;
        const query = searchParams.get("q")?.toLowerCase().trim() || "";
        const page = parseInt(searchParams.get("pageNumber") || "1", 10);
        const requestedPageSize = parseInt(searchParams.get("pageSize") || "20", 10);

        // If there's a query, we need to search by FIO locally
        // Fetch larger batch to filter, since Gateway doesn't search FIO
        const shouldFilterByFIO = query.length >= 2;
        const fetchPageSize = shouldFilterByFIO ? 200 : requestedPageSize;

        // Build URL for Gateway - don't pass 'q' to Gateway if we're doing FIO search
        const qs = new URLSearchParams();
        qs.set("pageNumber", "1");
        qs.set("pageSize", String(fetchPageSize));
        // Only pass query to Gateway if not doing FIO search (for login/email match on backend)
        if (!shouldFilterByFIO && query) {
            qs.set("q", query);
        }

        // 1. Fetch users from Gateway API
        const usersUrl = `${GATEWAY_API}/users?${qs.toString()}`;
        const usersRes = await fetch(usersUrl, {
            method: "GET",
            headers,
            cache: "no-store",
        });

        if (!usersRes.ok) {
            const errorText = await usersRes.text();
            console.error("Users API error:", usersRes.status, errorText);
            return NextResponse.json(
                { error: "Failed to fetch users", details: errorText },
                { status: usersRes.status }
            );
        }

        const usersData: UsersListResponse = await usersRes.json();

        // 2. Extract user IDs for profile batch fetch
        const userIds = usersData.items.map((u) => u.userId);

        if (userIds.length === 0) {
            // No users, return empty list
            return NextResponse.json(usersData);
        }

        // 3. Fetch user profiles from Organization API (includes FIO from HR)
        const profilesUrl = `${GATEWAY_API}/organization/users/profiles`;
        const profilesRes = await fetch(profilesUrl, {
            method: "POST",
            headers,
            body: JSON.stringify({ userIds }),
            cache: "no-store",
        });

        let profiles: Record<string, OrgUserProfile> = {};

        if (profilesRes.ok) {
            profiles = await profilesRes.json();
        } else {
            console.warn("Organization profiles fetch failed, continuing without enrichment");
        }

        // 4. Merge profile data into users
        let enrichedItems = usersData.items.map((user) => {
            const profile = profiles[user.userId];

            if (!profile) {
                return user; // No profile data, return as-is
            }

            // Merge FIO fields and avatarId from Organization/HR
            return {
                ...user,
                firstName: profile.firstName || user.firstName,
                lastName: profile.lastName || user.lastName,
                middleName: profile.middleName || user.middleName,
                avatarId: profile.avatarId,
            };
        });

        // 5. If FIO search enabled, filter by query locally
        if (shouldFilterByFIO) {
            enrichedItems = enrichedItems.filter((user) => {
                const searchFields = [
                    user.firstName,
                    user.lastName,
                    user.middleName,
                    user.login,
                    user.email,
                ].filter(Boolean).map(f => f!.toLowerCase());

                // Match any field containing the query
                return searchFields.some(field => field.includes(query));
            });
        }

        // 6. Apply pagination after FIO filtering
        const totalCount = enrichedItems.length;
        const startIndex = (page - 1) * requestedPageSize;
        const paginatedItems = enrichedItems.slice(startIndex, startIndex + requestedPageSize);

        // 7. Return enriched response
        return NextResponse.json({
            items: paginatedItems,
            totalCount,
            pageNumber: page,
            pageSize: requestedPageSize,
        });
    } catch (error: any) {
        console.error("Users API proxy error:", error);
        return NextResponse.json(
            { error: "Internal server error", details: error.message },
            { status: 500 }
        );
    }
}
