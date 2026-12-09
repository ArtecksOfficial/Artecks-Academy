/**
 * GET /api/charge/ecpay/[chargeId]?t=<token>
 *
 * Asks Django for an ECPay checkout form for a custom charge and returns a page
 * that submits it straight away (card / ATM / convenience store).
 */
import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

export async function GET(request: NextRequest, { params }: { params: Promise<{ chargeId: string }> }) {
  const { chargeId } = await params;
  if (!/^\d+$/.test(chargeId)) return NextResponse.json({ error: "Invalid charge." }, { status: 400 });
  const token = request.nextUrl.searchParams.get("t") ?? "";

  let res: Response;
  try {
    res = await fetch(`${BACKEND}/api/academy/charges/${chargeId}/ecpay/checkout/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ t: token }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Payment gateway unreachable." }, { status: 503 });
  }
  let data: { form_html?: string; error?: string } = {};
  try { data = await res.json(); } catch { /* ignore */ }
  if (!res.ok || !data.form_html) {
    return NextResponse.json({ error: data.error ?? "Could not create ECPay session." }, { status: res.ok ? 500 : res.status });
  }

  const html = `<!doctype html>
<html lang="zh-TW">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>付款中... | Artecks Academy</title>
  <style>
    body { margin: 0; display: flex; align-items: center; justify-content: center;
           min-height: 100vh; font-family: system-ui, sans-serif; background: #f8f9fa; }
    p { color: #555; font-size: 0.95rem; }
  </style>
</head>
<body>
  <p>正在前往付款頁面，請稍候…</p>
  ${data.form_html}
</body>
</html>`;
  return new NextResponse(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
