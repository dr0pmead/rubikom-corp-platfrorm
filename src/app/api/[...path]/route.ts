import { NextRequest, NextResponse } from "next/server";

// Disable SSL verification for development proxy to avoid UNABLE_TO_VERIFY_LEAF_SIGNATURE
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

export async function GET(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
    const params = await props.params;
    return handleProxy(req, params);
}

export async function POST(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
    const params = await props.params;
    return handleProxy(req, params);
}

export async function PUT(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
    const params = await props.params;
    return handleProxy(req, params);
}

export async function DELETE(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
    const params = await props.params;
    return handleProxy(req, params);
}

export async function PATCH(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
    const params = await props.params;
    return handleProxy(req, params);
}

// Actual target API
const TARGET_API = "https://api.rubikom.kz/api";

async function handleProxy(req: NextRequest, params: { path: string[] }) {
    // Reconstruct the URL path
    const path = params.path.join("/");
    const query = req.nextUrl.search;
    const targetUrl = `${TARGET_API}/${path}${query}`;

    // Prepare headers
    const headers = new Headers(req.headers);
    headers.delete("host"); // Let fetch set the host

    try {
        const body = req.method !== "GET" && req.method !== "HEAD" ? await req.blob() : undefined;

        const res = await fetch(targetUrl, {
            method: req.method,
            headers,
            body,
            cache: "no-store",
            redirect: "manual",
        });

        // Create response with same body/status
        const responseBody = await res.arrayBuffer();
        const proxiedRes = new NextResponse(responseBody, {
            status: res.status,
            statusText: res.statusText,
        });

        // Copy response headers (except Set-Cookie which must be appended, not set).
        res.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie") return;
            proxiedRes.headers.set(key, value);
        });

        // Preserve Set-Cookie as-is (including Domain=.rubikom.kz) so auth cookies work across subdomains.
        const setCookies = typeof (res.headers as any).getSetCookie === "function"
            ? (res.headers as any).getSetCookie()
            : (res.headers.get("set-cookie") ? [res.headers.get("set-cookie")] : []);

        for (const cookie of setCookies) {
            if (!cookie) continue;
            proxiedRes.headers.append("set-cookie", cookie);
        }

        return proxiedRes;
    } catch (e: any) {
        return new NextResponse(JSON.stringify({ error: "Proxy Failed", details: e.message }), {
            status: 502,
            headers: { "content-type": "application/json" }
        });
    }
}
