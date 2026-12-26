"use client";
// ─── Coaches & programs — its own page (was only a section of the homepage) ──
// The coaching team (from the backend), the programs and prices, why Artecks,
// and the next steps (book, packages, LINE).
// Dec 2026: each card shows trust stats counted from real lessons, the next open
// time, and clickable subject chips; a subject filter appears with 4+ coaches.
// Booking always goes through /book: no coach contact details are shown.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Award, CalendarClock, CalendarPlus, MessageCircle, Package } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import BrochureBanner from "@/app/components/BrochureBanner";
import AIBanner from "@/app/components/AIBanner";
import { useAuth } from "@/app/components/AuthContext";
import TeachWithUs from "@/app/components/TeachWithUs";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { Coach } from "@/lib/types";
import CoachAvatar from "../components/CoachAvatar";
import { routes } from "@/lib/platform";
import { PACKAGES_ENABLED } from "@/lib/features";
import { bioFor, pick as inLanguage } from "@/lib/coach-profile";
import { fromPriceLabel, nextOpenLabel, statLines, subjectChips } from "@/lib/coach-stats";

const FILTER_MIN_COACHES = 4;

const LINE_URL = "https://line.me/R/ti/p/@843yqhoa";

export default function CoachesClient({ coaches }: { coaches: Omit<Coach, "line_id">[] }) {
  const { locale } = useLanguage();
  const { user, isLoading: authLoading } = useAuth();
  // The program banners are for parents who aren't signed in yet (Dec 2026).
  const showBanners = !authLoading && !user;
  const zh = locale === "zh";
  const [subject, setSubject] = useState("");

  // A chip on a coach's own page links here as /coaches?subject=<chip>.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("subject");
    if (q) setSubject(q);
  }, []);

  // Every subject any coach lists, most common first (case-insensitive).
  const allSubjects = useMemo(() => {
    const count = new Map<string, { label: string; n: number }>();
    for (const c of coaches) {
      for (const x of subjectChips(c.subjects)) {
        const k = x.toLowerCase();
        const cur = count.get(k);
        count.set(k, { label: cur?.label ?? x, n: (cur?.n ?? 0) + 1 });
      }
    }
    return [...count.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).map((x) => x.label);
  }, [coaches]);

  const showFilter = coaches.length >= FILTER_MIN_COACHES && allSubjects.length > 1;
  const pick = (x: string) => {
    const next = subject.toLowerCase() === x.toLowerCase() ? "" : x;
    setSubject(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("subject", next); else url.searchParams.delete("subject");
    window.history.replaceState(null, "", url.toString());
  };
  const shown = subject
    ? coaches.filter((c) => subjectChips(c.subjects).some((x) => x.toLowerCase() === subject.toLowerCase()))
    : coaches;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-12">
        <header>
          <p className="text-sm font-semibold text-[#A07C34]">{zh ? "林口 · 台北 · 5–12 歲" : "Linkou & Taipei · Ages 5–12"}</p>
          <h1 className="mt-1 font-serif-tc text-3xl sm:text-4xl font-black text-[#13223F]">{zh ? "教練與課程" : "Coaches & programs"}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#5B6478]">
            {zh
              ? "西洋棋、英文寫作、AI 等多元課程，全程英語授課。每堂 60 分鐘，可選一對一、一對二或小班。所有課程都在 Artecks 預約與付款。"
              : "Chess, English writing, AI and more, taught fully in English. 60-minute lessons, 1-on-1, paired or small group. Every lesson is booked and paid through Artecks."}
          </p>
        </header>

        {coaches.length > 0 && (
          <section aria-labelledby="team">
            <h2 id="team" className="font-serif-tc text-2xl font-black text-[#13223F]">{zh ? "我們的教練" : "Our coaches"}</h2>
            {showFilter && (
              <div className="mt-4 -mx-4 px-4 overflow-x-auto sm:mx-0 sm:px-0" role="group" aria-label={zh ? "依科目篩選" : "Filter by subject"}>
                <div className="flex gap-2 w-max sm:w-auto sm:flex-wrap">
                  <button type="button" onClick={() => pick("")} aria-pressed={!subject}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold ${!subject ? "bg-[#13223F] text-white" : "bg-white border border-[#E2DDD2] text-[#13223F]"}`}>
                    {zh ? "全部" : "All"}
                  </button>
                  {allSubjects.map((x) => {
                    const on = subject.toLowerCase() === x.toLowerCase();
                    return (
                      <button key={x} type="button" onClick={() => pick(x)} aria-pressed={on}
                        className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold ${on ? "bg-[#13223F] text-white" : "bg-white border border-[#E2DDD2] text-[#13223F]"}`}>
                        {x}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {shown.length === 0 ? (
              <p className="mt-5 text-sm text-[#5B6478]">
                {zh ? "目前沒有教這個科目的老師。" : "No coaches teach this subject yet."}{" "}
                <button type="button" onClick={() => pick("")} className="font-bold text-[#A07C34] hover:underline">{zh ? "看全部老師" : "Show all coaches"}</button>
              </p>
            ) : (
            <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {shown.map((c) => {
                const lines = statLines(c.stats, zh);
                const price = fromPriceLabel(c.stats?.from_price_twd, zh);
                const next = nextOpenLabel(c.stats?.next_open, zh);
                const best = inLanguage(c.top_achievement?.text, c.top_achievement?.text_zh, zh);
                return (
                  <li key={c.id} className="relative flex flex-col rounded-3xl border border-[#E2DDD2] bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <CoachAvatar coach={c} className="h-12 w-12 rounded-full" initialsClassName="bg-[#13223F] text-sm font-black text-[#E7C98A]" />
                      <div className="min-w-0">
                        <p className="font-black text-[#13223F] truncate">
                          {/* The link's ::after covers the whole card, so the card is clickable. */}
                          <Link href={routes.coach(c)} className="after:absolute after:inset-0 after:rounded-3xl hover:underline">{c.name}</Link>
                          {c.name_zh && <span className="ml-1.5 font-semibold text-[#5B6478]">{c.name_zh}</span>}
                        </p>
                        {(c.title || c.title_zh) && <p className="text-xs font-semibold text-[#A07C34]">{inLanguage(c.title, c.title_zh, zh)}</p>}
                      </div>
                    </div>
                    {subjectChips(c.subjects).length > 0 && (
                      <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
                        {subjectChips(c.subjects).map((x) => (
                          <button key={x} type="button" onClick={() => pick(x)} aria-pressed={subject.toLowerCase() === x.toLowerCase()}
                            title={zh ? `看所有教「${x}」的老師` : `See every coach who teaches ${x}`}
                            className="rounded-full bg-[#FBF5E8] px-2.5 py-0.5 text-[11px] font-bold text-[#A07C34] hover:bg-[#F3E6C8]">
                            {x}
                          </button>
                        ))}
                      </div>
                    )}
                    {best && (
                      <p className="mt-3 flex items-start gap-1.5 text-sm font-bold text-[#13223F]">
                        <Award size={16} className="mt-0.5 shrink-0 text-[#A07C34]" aria-hidden /> {best}
                      </p>
                    )}
                    {(lines.length > 0 || price) && (
                      <ul className="mt-3 flex flex-col gap-0.5 text-xs text-[#3A4256]">
                        {price && <li className="font-black text-[#13223F]">{price}</li>}
                        {lines.map((x) => <li key={x}>✓ {x}</li>)}
                      </ul>
                    )}
                    {c.bio && <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-[#5B6478]">{bioFor(c.bio, zh)}</p>}
                    <p className="mt-auto pt-3 flex items-center gap-1.5 text-xs font-bold text-[#13223F]">
                      <CalendarClock size={14} className="text-[#A07C34]" aria-hidden />
                      {next ?? (zh ? "沒有近期空檔，歡迎留言詢問" : "Message to ask")}
                    </p>
                  </li>
                );
              })}
            </ul>
            )}
          </section>
        )}

        {showBanners && (
          <section aria-label={zh ? "課程與特色" : "Programs and why us"} className="flex flex-col gap-8">
            <BrochureBanner locale={locale} />
            <AIBanner locale={locale} />
          </section>
        )}

        <section className="rounded-3xl border border-[#E2DDD2] bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="font-serif-tc text-2xl font-black text-[#13223F]">{zh ? "下一步" : "Next steps"}</h2>
          <div className={`mt-5 grid grid-cols-1 gap-3 ${PACKAGES_ENABLED ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            <Link href="/book" className="flex items-center justify-center gap-2 rounded-2xl bg-[#C49A4A] px-4 py-3.5 text-sm font-black text-[#0E1E3A] hover:bg-[#D4AE63]">
              <CalendarPlus size={17} aria-hidden /> {zh ? "預約課程" : "Book a lesson"}
            </Link>
            {PACKAGES_ENABLED && (
              <Link href="/packages" className="flex items-center justify-center gap-2 rounded-2xl bg-[#13223F] px-4 py-3.5 text-sm font-black text-white hover:bg-[#1c2f55]">
                <Package size={17} aria-hidden /> {zh ? "課程套票" : "Lesson packages"}
              </Link>
            )}
            <a href={LINE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#06C755] px-4 py-3.5 text-sm font-black text-white hover:opacity-90">
              <MessageCircle size={17} aria-hidden /> {zh ? "LINE 詢問" : "Ask us on LINE"}
            </a>
          </div>
        </section>

        <TeachWithUs />
      </main>
    </div>
  );
}
