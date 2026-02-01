import { NextResponse } from "next/server";

export async function GET() {
    return NextResponse.json({
        desc: "Debug Environment Variables",
        NEXT_PUBLIC_RPLUS_API_URL: process.env.NEXT_PUBLIC_RPLUS_API_URL,
        RPLUS_INTERNAL_API_URL: process.env.RPLUS_INTERNAL_API_URL,
        NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
        NODE_ENV: process.env.NODE_ENV,
        RPLUS_API_URL: process.env.RPLUS_API_URL, // In case it's named this
    });
}
