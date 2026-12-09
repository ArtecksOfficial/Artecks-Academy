/**
 * /charge/linepay/cancel — LINE Pay sends the parent here when they cancel a
 * custom-charge payment (?orderId=…). Nothing was charged; send them back to the
 * charge page so they can pick another way to pay.
 */
import { redirect } from "next/navigation";
import L from "@/app/components/L";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

export const dynamic = "force-dynamic";

export default async function ChargeLinePayCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId = "" } = await searchParams;
  let back: string | null = null;
  if (orderId) {
    try {
      const res = await fetch(`${BACKEND}/api/academy/charges/linepay/cancel/?orderId=${encodeURIComponent(orderId)}`, {
        cache: "no-store",
      });
      const data: { charge_id?: number; t?: string } = await res.json();
      if (data.charge_id && data.t) back = `/charge/${data.charge_id}?t=${encodeURIComponent(data.t)}`;
    } catch {
      /* fall through to the plain message */
    }
  }
  if (back) redirect(back);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <p className="text-sm text-gray-600 text-center">
        <L en="Payment cancelled. Use the link we sent you on LINE to try again." zh="已取消付款。請使用我們在 LINE 傳給您的連結再試一次。" />
      </p>
    </div>
  );
}
