import { NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/lib/auth/refresh";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
    const cookieStore = await cookies();
    const refreshToken =
        cookieStore.get("refresh_token")?.value ||
        cookieStore.get("refreshToken")?.value;
    const deviceId =
        cookieStore.get("device_id")?.value ||
        cookieStore.get("deviceId")?.value;

    if (!refreshToken) {
        return NextResponse.json({ error: "No refresh token" }, { status: 401 });
    }

    const success = await refreshSession(refreshToken, deviceId ?? "");

    if (success) {
        return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Refresh failed" }, { status: 401 });
}
