// GET  /api/starter-pack → Django /api/academy/starter-pack/  (parent's JWT forwarded when signed in)
// POST /api/starter-pack {student} → claims the pack for that child
import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

async function forward(req: NextRequest, body?: string) {
  const auth = req.headers.get("authorization");
  try {
    const res = await fetch(`${BACKEND}/api/academy/starter-pack/`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
      body, cache: "no-store",
    });
    return new NextResponse(await res.text(), { status: res.status, headers: { "Content-Type": "application/json" } });
  } catch {
    return NextResponse.json({ detail: "Backend unreachable." }, { status: 502 });
  }
}

export const GET = (req: NextRequest) => forward(req);
export const POST = async (req: NextRequest) => forward(req, await req.text());
