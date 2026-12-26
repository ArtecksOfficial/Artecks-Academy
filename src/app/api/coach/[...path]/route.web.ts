// /api/coach/* → Django /api/academy/coach/*
// Forwards the coach's JWT. Only whitelisted path shapes are proxied so this
// can't be used to reach other backend endpoints.

import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

const ALLOWED = [
  /^me$/,
  /^me\/photo$/,
  /^me\/details$/,
  /^apply$/,
  /^agreement$/,
  /^onboarding$/,
  /^onboarding\/agreement$/,
  /^sessions$/,
  /^classes$/,
  /^sessions\/\d+$/,
  /^bookings\/\d+\/(attend|report)$/,
  /^availability$/,
  /^availability\/\d+$/,
  /^time-off$/,
  /^homework$/,
  /^homework\/\d+$/,
  /^homework\/\d+\/done$/,
  /^time-off\/\d+$/,
  /^calendar$/,
  /^calendar-link$/,
  /^feedback$/,
  /^arena$/,
  /^packages$/,
  /^arena\/\d+\/results$/,
];

type Ctx = { params: Promise<{ path: string[] }> };

async function proxy(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  const joined = (path ?? []).join("/");
  if (!ALLOWED.some((re) => re.test(joined))) {
    return NextResponse.json({ detail: "Not found." }, { status: 404 });
  }

  const auth = req.headers.get("authorization");
  if (!auth) return NextResponse.json({ detail: "Not logged in." }, { status: 401 });

  const search = req.nextUrl.search || "";
  const url = `${BACKEND}/api/academy/coach/${joined}/${search}`;
  // Photo uploads are multipart: pass the body and its boundary through as-is.
  const reqType = req.headers.get("content-type") ?? "";
  const multipart = reqType.startsWith("multipart/form-data");
  const init: RequestInit = {
    method: req.method,
    headers: { Authorization: auth, "Content-Type": multipart ? reqType : "application/json" },
    cache: "no-store",
  };
  if (req.method !== "GET" && req.method !== "DELETE") {
    init.body = multipart ? await req.arrayBuffer() : await req.text();
  }

  try {
    const res = await fetch(url, init);
    if (res.status === 204) return new NextResponse(null, { status: 204 });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { "Content-Type": res.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return NextResponse.json({ detail: "Backend unreachable." }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
