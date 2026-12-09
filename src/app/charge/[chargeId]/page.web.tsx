// ─── /charge/[chargeId]?t=<token> — pay link for anything that isn't a lesson ─
// e.g. books the academy bought for a family. The owner creates the charge in
// Django admin (title + amount) and sends this link on LINE. Parents pay with
// LINE Pay, ECPay or bank transfer — same as the lesson /pay page.
import type { Metadata } from "next";
import ChargeClient, { type ChargeInfo } from "./ChargeClient";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Payment · Artecks Academy",
  robots: { index: false, follow: false },
};

async function fetchInfo(id: string, t: string): Promise<ChargeInfo | null> {
  if (!/^\d+$/.test(id) || !t) return null;
  try {
    const res = await fetch(
      `${BACKEND}/api/academy/charges/${id}/pay-info/?t=${encodeURIComponent(t)}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    return (await res.json()) as ChargeInfo;
  } catch {
    return null;
  }
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ chargeId: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { chargeId } = await params;
  const { t = "" } = await searchParams;
  const info = await fetchInfo(chargeId, t);
  return <ChargeClient info={info} token={t} />;
}
