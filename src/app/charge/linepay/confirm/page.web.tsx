/**
 * /charge/linepay/confirm — LINE Pay sends the parent here after they approve a
 * custom-charge payment (?transactionId=…&orderId=…). Django captures the payment
 * and marks the charge paid.
 *
 * CRITICAL: transactionId stays a string (19-digit number loses precision in JS).
 */
import L from "@/app/components/L";
import Link from "next/link";
import { CheckCircle, XCircle } from "lucide-react";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

export const dynamic = "force-dynamic";

interface Result {
  success: boolean;
  charge_id?: number;
  t?: string;
  error?: string;
}

async function confirm(transactionId: string, orderId: string): Promise<Result> {
  try {
    const res = await fetch(
      `${BACKEND}/api/academy/charges/linepay/confirm/` +
        `?transactionId=${encodeURIComponent(transactionId)}&orderId=${encodeURIComponent(orderId)}`,
      { cache: "no-store" },
    );
    const data = await res.json();
    return { success: res.ok && !!data.success, charge_id: data.charge_id, t: data.t, error: data.error };
  } catch {
    return { success: false, error: "Could not reach payment gateway." };
  }
}

export default async function ChargeLinePayConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ transactionId?: string; orderId?: string }>;
}) {
  const p = await searchParams;
  const transactionId = (p.transactionId ?? "").trim();
  const orderId = (p.orderId ?? "").trim();
  const result: Result =
    transactionId && orderId ? await confirm(transactionId, orderId) : { success: false, error: "Missing payment parameters." };
  const backHref =
    result.charge_id && result.t ? `/charge/${result.charge_id}?t=${encodeURIComponent(result.t)}` : null;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4" style={{ fontFamily: "system-ui, sans-serif" }}>
      <div className="bg-white rounded-3xl shadow-lg border border-gray-100 max-w-sm w-full overflow-hidden">
        <div
          className={`px-6 py-8 text-center text-white ${
            result.success ? "bg-gradient-to-br from-emerald-500 to-teal-500" : "bg-gradient-to-br from-red-500 to-rose-500"
          }`}
        >
          {result.success ? <CheckCircle size={48} className="mx-auto mb-3" /> : <XCircle size={48} className="mx-auto mb-3" />}
          <h1 className="text-xl font-black">
            {result.success ? <L en="Payment Confirmed!" zh="付款成功！" /> : <L en="Payment Not Completed" zh="尚未完成付款" />}
          </h1>
          <p className={`text-sm mt-1 ${result.success ? "text-emerald-100" : "text-red-100"}`}>
            {result.success ? (
              <L en="Your LINE Pay payment is confirmed. Thank you!" zh="LINE Pay 付款成功，謝謝！" />
            ) : (
              <L en="The payment wasn't completed. Go back and try again." zh="付款沒有完成，請回到付款頁再試一次。" />
            )}
          </p>
        </div>
        <div className="px-6 py-6 flex flex-col gap-3">
          {!result.success && result.error && <p className="text-xs text-gray-500 text-center">{result.error}</p>}
          {backHref && (
            <Link
              href={backHref}
              className="w-full flex items-center justify-center rounded-2xl bg-[#13223F] hover:bg-[#1C3157] text-white text-sm font-bold py-4"
            >
              <L en="Back to payment page" zh="回到付款頁" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
