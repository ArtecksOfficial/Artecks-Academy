import { NextRequest, NextResponse } from "next/server";

// Lessons are no longer paid through Stripe (Dec 2026): the backend's Stripe lesson checkout
// answers 410. Old links to /api/pay/<booking> go to ECPay (card / ATM) instead.
// Membership subscriptions still use Stripe via /api/subscribe.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const { bookingId } = await params;
  if (!bookingId || isNaN(Number(bookingId))) {
    return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
  }
  return NextResponse.redirect(new URL(`/api/pay/ecpay/${bookingId}`, request.url), { status: 303 });
}
