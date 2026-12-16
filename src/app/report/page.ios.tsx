"use client";
// iOS build: /report/?id=123&t=<token> (web: /report/123?t=<token> via [bookingId]/page.web.tsx).
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PageStatus from "@/components/PageStatus";
import ReportLoader from "./ReportLoader";

function ReportFromQuery() {
  const q = useSearchParams();
  return <ReportLoader bookingId={q.get("id") ?? ""} token={q.get("t") ?? ""} />;
}

export default function ReportPage() {
  return (
    <Suspense fallback={<PageStatus kind="loading" />}>
      <ReportFromQuery />
    </Suspense>
  );
}
