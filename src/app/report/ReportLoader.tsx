"use client";
// ─── Lesson report loader (web and iOS) ──────────────────────────────────────
// Reports are private: they open with the link's own token (?t=) or with the
// login of the family, the lesson's coach or staff. The server answers "not
// found" for everything else, so this page never says whether a report exists.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import PageStatus from "@/components/PageStatus";
import LineLoginButton from "@/app/components/LineLoginButton";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { routes } from "@/lib/platform";
import type { BookingReport } from "@/lib/types";
import ReportCard from "./[bookingId]/ReportCard";
import { toReportCardProps } from "./[bookingId]/report-props";

type State = { kind: "loading" | "error" | "closed" } | { kind: "ok"; report: BookingReport };

export default function ReportLoader({ bookingId, token }: { bookingId: string; token: string }) {
  const { user, isLoading } = useAuth();
  const [state, setState] = useState<State>({ kind: "loading" });
  const userId = user?.id ?? null;

  useEffect(() => {
    if (isLoading) return;
    if (!/^\d+$/.test(bookingId)) { setState({ kind: "closed" }); return; }
    let live = true;
    const base = `/api/bookings/${bookingId}/report`;
    const get = (url: string, headers?: HeadersInit) => fetch(url, { cache: "no-store", headers });
    (async () => {
      setState({ kind: "loading" });
      try {
        // The link's token first; a login is the fallback (e.g. an old link without a token).
        let res = token ? await get(`${base}?t=${encodeURIComponent(token)}`) : null;
        if (!res?.ok && (userId !== null || !token)) res = await get(base, authHeaders());
        if (!live) return;
        if (res?.ok) { const report = (await res.json()) as BookingReport; if (live) setState({ kind: "ok", report }); return; }
        setState({ kind: res && res.status < 500 ? "closed" : "error" });
      } catch {
        if (live) setState({ kind: "error" });
      }
    })();
    return () => { live = false; };
  }, [bookingId, token, userId, isLoading]);

  if (state.kind === "ok") return <ReportCard {...toReportCardProps(bookingId, state.report)} />;
  if (state.kind === "closed") return <ReportClosed bookingId={bookingId} signedIn={userId !== null} />;
  return <PageStatus kind={state.kind} />;
}

function ReportClosed({ bookingId, signedIn }: { bookingId: string; signedIn: boolean }) {
  const { locale, t } = useLanguage();
  const zh = locale === "zh";
  const next = routes.report(bookingId);
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F6F4EF] px-4">
      <section className="w-full max-w-sm rounded-3xl bg-white border border-[#E2DDD2] p-6 shadow-sm flex flex-col gap-4 text-center">
        <Lock size={28} className="mx-auto text-[#C49A4A]" aria-hidden />
        <h1 className="text-xl font-black text-[#13223F]">{zh ? "這份學習報告是私人的" : "This lesson report is private"}</h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          {signedIn
            ? (zh ? "這個帳號無法開啟這份報告。請從「孩子的課程」開啟，或透過 LINE 聯絡我們。" : "This account can't open this report. Open it from My kids' lessons, or message us on LINE.")
            : (zh ? "請登入家長帳號查看。如果預約時沒有帳號，可以用電話號碼和孩子的名字查詢。" : "Log in to your parent account to see it. If you booked without an account, look it up with your phone number and your child's name.")}
        </p>
        {!signedIn && (
          <>
            <LineLoginButton next={next} label={t("pkgLoginLine")} />
            <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-sm font-bold text-[#A07C34]">{t("pkgLoginEmail")}</Link>
          </>
        )}
        <Link href="/bookings/mine" className="text-sm font-semibold text-[#13223F] underline">
          {signedIn ? (zh ? "孩子的課程" : "My kids' lessons") : (zh ? "用電話號碼查詢" : "Find it with my phone number")}
        </Link>
      </section>
    </main>
  );
}
