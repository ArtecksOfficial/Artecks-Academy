/**
 * ECPay OrderResultURL for custom charges.
 *
 * ECPay sends the parent's browser here (form POST) after checkout. The posted
 * fields are never trusted — we go back to the charge page, which shows the status
 * Django recorded from ECPay's server-to-server callback.
 */
import { NextRequest, NextResponse } from "next/server";

function back(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("charge_id") ?? "";
  const t = req.nextUrl.searchParams.get("t") ?? "";
  if (!/^\d+$/.test(id) || !/^[0-9a-f]{1,64}$/.test(t)) {
    return NextResponse.redirect(new URL("/", req.nextUrl.origin), { status: 303 });
  }
  const url = new URL(`/charge/${id}`, req.nextUrl.origin);
  url.searchParams.set("t", t);
  return NextResponse.redirect(url, { status: 303 });
}

export async function POST(req: NextRequest) {
  return back(req);
}

export async function GET(req: NextRequest) {
  return back(req);
}
