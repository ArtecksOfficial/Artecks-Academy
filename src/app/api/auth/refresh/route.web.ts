// POST /api/auth/refresh  { refresh } -> { access, refresh }
// Proxies to Django /api/auth/refresh/. Refresh tokens are single-use: the reply holds the next one.

import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (typeof body.refresh !== "string" || !body.refresh) {
    return NextResponse.json({ detail: "refresh required" }, { status: 400 });
  }
  try {
    const res = await fetch(`${BACKEND}/api/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: body.refresh }),
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: "fetch failed" }, { status: 502 });
  }
}
