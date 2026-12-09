/**
 * GET /api/charge/linepay/[chargeId]?t=<token>
 *
 * Asks Django for a LINE Pay payment for a custom charge, then sends the browser
 * to LINE Pay. On failure, goes back to the charge page with the reason.
 */
import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

export async function GET(request: NextRequest, { params }: { params: Promise<{ chargeId: string }> }) {
  const { chargeId } = await params;
  if (!/^\d+$/.test(chargeId)) return NextResponse.json({ error: "Invalid charge." }, { status: 400 });
  const token = request.nextUrl.searchParams.get("t") ?? "";
  const origin = new URL(request.url).origin;

  const djangoUrl =
    `${BACKEND}/api/academy/charges/${chargeId}/linepay/request/` +
    `?t=${encodeURIComponent(token)}` +
    `&confirm_url=${encodeURIComponent(`${origin}/charge/linepay/confirm`)}` +
    `&cancel_url=${encodeURIComponent(`${origin}/charge/linepay/cancel`)}`;

  const back = (message: string) => {
    const url = new URL(`/charge/${chargeId}`, origin);
    url.searchParams.set("t", token);
    url.searchParams.set("lp_error", message);
    return NextResponse.redirect(url, { status: 303 });
  };

  let res: Response;
  try {
    res = await fetch(djangoUrl, { cache: "no-store" });
  } catch {
    return back("Payment gateway unreachable.");
  }
  let data: { payment_url_web?: string; error?: string } = {};
  try { data = await res.json(); } catch { /* ignore */ }
  if (!res.ok || !data.payment_url_web) return back(data.error ?? "Could not start LINE Pay.");
  return NextResponse.redirect(data.payment_url_web, { status: 303 });
}
