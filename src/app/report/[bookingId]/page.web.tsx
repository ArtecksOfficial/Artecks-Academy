// ─── /report/[bookingId]?t=<token> — post-class report card ──────────────────
// Loaded in the browser, not here, so a signed-in parent's login can open it too.
// The title stays generic: link previews must not show a family's name.
import type { Metadata } from "next";
import ReportLoader from "../ReportLoader";

export const metadata: Metadata = {
  title: "學習報告 — Artecks Academy",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ReportPage({ params, searchParams }: {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { bookingId } = await params;
  const { t } = await searchParams;
  return <ReportLoader bookingId={bookingId} token={typeof t === "string" ? t : ""} />;
}
