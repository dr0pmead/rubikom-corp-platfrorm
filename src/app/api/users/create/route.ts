import { NextRequest, NextResponse } from "next/server";

// Disable SSL verification for development
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const GATEWAY_API = "https://api.rubikom.kz";

export async function POST(req: NextRequest) {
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

        // Build headers for backend request
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
        };
        if (authHeader) headers["Authorization"] = authHeader;
        if (cookieHeader) headers["Cookie"] = cookieHeader;

        // Get request body
        const body = await req.json();

        // Forward to Gateway Users API (which calls Auth via gRPC)
        // Gateway handles permission checks and routes to Auth gRPC CreateUser
        const gatewayUrl = `${GATEWAY_API}/api/users`;
        const authRes = await fetch(gatewayUrl, {
            method: "POST",
            headers,
            body: JSON.stringify(body),
            cache: "no-store",
        });

        if (!authRes.ok) {
            const errorText = await authRes.text();
            console.error("Auth API error:", authRes.status, errorText);

            try {
                const errorJson = JSON.parse(errorText);
                return NextResponse.json(errorJson, { status: authRes.status });
            } catch {
                return NextResponse.json(
                    { error: "Failed to create user", details: errorText },
                    { status: authRes.status }
                );
            }
        }

        const data = await authRes.json();
        return NextResponse.json(data);
    } catch (error: any) {
        console.error("Auth proxy error:", error);
        return NextResponse.json(
            { error: "Internal server error", details: error.message },
            { status: 500 }
        );
    }
}
