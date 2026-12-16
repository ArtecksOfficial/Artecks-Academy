// GET /api/bookings/:id/report?t=<token> → Django /api/academy/bookings/:id/report/
// Django decides who may read it: the link's token, or the caller's login.
import { NextRequest, NextResponse } from "next/server";
import { ACADEMY, forward } from "@/lib/proxy";

type Ctx = { params: Promise<{ bookingId: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { bookingId } = await ctx.params;
  if (!/^\d+$/.test(bookingId)) return NextResponse.json({ detail: "Not found." }, { status: 404 });
  const t = req.nextUrl.searchParams.get("t");
  const auth = req.headers.get("authorization");
  return forward(`${ACADEMY}/bookings/${bookingId}/report/${t ? `?t=${encodeURIComponent(t)}` : ""}`,
    auth ? { headers: { Authorization: auth } } : {});
}
