"use client";
// ─── Homepage for visitors ────────────────────────────────────────────────────
// Looks like the parents' dashboard on purpose: same bar, same banner, same light
// cards. The log-in card sits where a signed-in parent sees their kids, and what a
// new parent needs (prices, why us, FAQ) follows. Signed-in parents only see this
// through /#faq and /#line-contact.

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronDown, GraduationCap } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";
import { useOneOnOnePrice } from "@/lib/prices";
import { TEACH_URL } from "@/lib/teach";
import { useAuth } from "./AuthContext";
import { PROGRAMS, WHY } from "./BrochureBanner";
import LoginCard from "./LoginCard";
import OfferBanner from "./OfferBanner";

const card = "rounded-3xl bg-white border border-[#E2DDD2] p-5 sm:p-6 shadow-sm";

function Card({ id, title, sub, children }: { id?: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} className={`${card} scroll-mt-24`}>
      <h2 className="font-serif-tc text-2xl font-black text-[#13223F]">{title}</h2>
      {sub && <p className="mt-1 text-sm text-[#5B6478]">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

// ── FAQ Item ──────────────────────────────────────────────────────────────────

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);

  const renderAnswer = (text: string) => {
    const blocks = text.split("\n\n");
    return blocks.map((block, bi) => {
      const lines = block.split("\n");
      const isList = lines.every(l => l.startsWith("• "));
      if (isList) {
        return (
          <ul key={bi} className="list-disc list-inside space-y-1 mt-2">
            {lines.map((l, li) => (
              <li key={li}>{l.slice(2)}</li>
            ))}
          </ul>
        );
      }
      const mixed = lines.some(l => l.startsWith("• "));
      if (mixed) {
        return (
          <div key={bi} className="mt-2 space-y-1">
            {lines.map((l, li) =>
              l.startsWith("• ") ? (
                <div key={li} className="flex gap-2">
                  <span className="text-gray-400 flex-shrink-0">•</span>
                  <span>{l.slice(2)}</span>
                </div>
              ) : (
                <p key={li} className={li > 0 ? "mt-1" : ""}>{l}</p>
              )
            )}
          </div>
        );
      }
      return <p key={bi} className={bi > 0 ? "mt-2" : ""}>{block}</p>;
    });
  };

  return (
    <div className="border border-[#E2DDD2] rounded-2xl bg-[#F6F4EF] overflow-hidden">
      <button
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#FBF5E8] transition-colors"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <span className="font-bold text-gray-900 text-sm">{q}</span>
        <ChevronDown
          size={16}
          className={`text-gray-400 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="px-5 pb-4">
          <div className="text-sm text-gray-600 leading-relaxed">{renderAnswer(a)}</div>
        </div>
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function HomePageContent() {
  const { locale, t } = useLanguage();
  const { user } = useAuth();
  const oneOnOne = useOneOnOnePrice();
  const zh = locale === "zh";
  const l = zh ? "zh" : "en";
  const tx = (v: string | { en: string; zh: string }) => (typeof v === "string" ? v : v[l]);

  return (
    <div className="min-h-screen bg-[#F6F4EF]">
      <SiteHeader />
      <main id="home" className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        <div>
          <h1 className="font-serif-tc text-3xl font-black text-[#13223F]">{zh ? "歡迎來到 Artecks Academy" : "Welcome to Artecks Academy"}</h1>
          <p className="mt-1 text-sm text-gray-600">{zh ? "全英語授課的兒童課程 · 林口 · 台北 · 5–12 歲" : "Classes for kids, taught in English · Linkou & Taipei · Ages 5–12"}</p>
        </div>

        <OfferBanner zh={zh} chessFirst />

        <nav aria-label={zh ? "課程" : "Our classes"} className="grid grid-cols-2 gap-3">
          {[
            { href: "#chess-lessons", icon: "♞", name: zh ? "西洋棋" : "Chess", line: zh ? "課程與價格" : "Lessons and prices" },
            { href: "/ai-for-kids", icon: "🤖", name: zh ? "AI 兒童課程" : "AI for kids", line: zh ? "新課程 · 看內容" : "New · See the class" },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="flex items-center gap-3 rounded-2xl border border-[#E2DDD2] bg-white p-4 shadow-sm transition-colors hover:border-[#C49A4A]">
              <span aria-hidden="true" className="text-2xl leading-none text-[#13223F]">{c.icon}</span>
              <span className="min-w-0">
                <span className="block font-black leading-tight text-[#13223F]">{c.name}</span>
                <span className="mt-0.5 block text-xs font-bold text-[#A07C34]">{c.line} →</span>
              </span>
            </Link>
          ))}
        </nav>

        {!user && <LoginCard />}

        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { v: "40+", l: zh ? "位學員" : "students taught" },
            { v: zh ? "2024 全國冠軍" : "2024 champion", l: zh ? "創辦人（西洋棋公開組）" : "founder, national chess open" },
            { v: zh ? "一對一 · 小班" : "1-on-1 & groups", l: zh ? "依年齡與程度配對" : "matched by age & level" },
            { v: "100%", l: zh ? "英語授課" : "taught in English" },
          ].map(({ v, l }) => (
            <div key={l} className="rounded-2xl bg-white border border-[#E2DDD2] p-4 shadow-sm">
              <dt className="sr-only">{l}</dt>
              <dd className="text-xl font-black text-[#13223F] leading-tight">{v}</dd>
              <dd className="mt-1.5 text-[11px] text-gray-500">{l}</dd>
            </div>
          ))}
        </dl>

        <Card id="chess-lessons" title={zh ? "西洋棋課程與價格" : "Chess lessons and prices"} sub={zh ? "每堂 60 分鐘，每堂課分開付款，不需預付。" : "60-minute lessons. Pay one lesson at a time, nothing upfront."}>
          <ul className="grid gap-3 sm:grid-cols-3">
            {PROGRAMS.map((p) => (
              <li key={p.title.en} className="rounded-2xl bg-[#F6F4EF] px-4 py-3">
                <p className="font-bold text-[#13223F]">{tx(p.title)}</p>
                <p className="text-xs text-[#5B6478]">{tx(p.fmt)}</p>
                <p className="mt-2 font-black text-[#13223F]">{tx(p.price).replace("{p1}", oneOnOne)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/book" className="rounded-full bg-[#13223F] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90">{zh ? "預約課程" : "Book a lesson"}</Link>
            <Link href="/coaches" className="text-sm font-bold text-[#A07C34]">{zh ? "認識我們的教練 →" : "Meet our coaches →"}</Link>
          </div>
        </Card>

        <Card title={zh ? "為什麼選擇 Artecks Academy？" : "Why Artecks Academy?"}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {WHY.map((w) => (
              <li key={w.en} className="flex items-center gap-3 rounded-2xl bg-[#F6F4EF] px-4 py-3">
                <span className="text-xl" aria-hidden="true">{w.icon}</span>
                <p className="text-sm font-semibold text-[#13223F]">{w[l]}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t("whyChessTitle")} sub={t("whyChessSub")}>
          <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {(["♙", "♘", "♗", "♖", "♕", "♔"] as const).map((piece, i) => (
              <li key={piece} className="flex gap-3">
                <span aria-hidden="true" className="w-8 shrink-0 text-3xl leading-none text-[#C49A4A]">{piece}</span>
                <div>
                  <p className="font-bold text-[#13223F]">{t(`whyChess${i + 1}Title` as DictionaryKey)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#5B6478]">{t(`whyChess${i + 1}Desc` as DictionaryKey)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t("roadmapTitle")} sub={t("roadmapSub")}>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="rounded-2xl bg-[#F6F4EF] px-4 py-3">
                <p className="text-xs font-bold text-[#A07C34]">{t(`roadmapL${n}Badge` as DictionaryKey)}</p>
                <p className="mt-0.5 font-bold text-[#13223F]">{t(`roadmapL${n}Title` as DictionaryKey)}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#5B6478]">{t(`roadmapL${n}Desc` as DictionaryKey)}</p>
                <p className="mt-2 text-xs text-gray-500">{t(`roadmapL${n}Skills` as DictionaryKey)}</p>
              </li>
            ))}
          </ol>
        </Card>

        <Card id="faq" title={t("faqTitle")} sub={t("faqSub")}>
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <FaqItem key={n} q={t(`faq${n}Q` as DictionaryKey)} a={t(`faq${n}A` as DictionaryKey).replace("{p1}", oneOnOne)} />
            ))}
          </div>
        </Card>

        <Card id="line-contact" title={zh ? "有問題嗎？" : "Questions?"} sub={zh ? "在 LINE 上問我們排課、程度或費用。" : "Ask us on LINE about times, levels or prices."}>
          <a href="https://lin.ee/6cna1xVd" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#06C755] px-6 py-3 text-sm font-bold text-white hover:bg-[#05b34c]">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63.349 0 .631.285.631.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.281.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/></svg>
            {zh ? "在 LINE 上聯絡我們" : "Message us on LINE"}
          </a>
        </Card>

        <Link href={TEACH_URL}
          className="flex items-center gap-2 rounded-2xl bg-[#FBF5E8] border border-[#E7C98A] px-4 py-3 text-sm font-bold text-[#13223F] hover:border-[#C49A4A] transition-colors">
          <GraduationCap size={17} className="text-[#A07C34] flex-shrink-0" aria-hidden />
          {zh ? "想用英文教孩子嗎？成為我們的老師 →" : "Want to teach kids in English? Become a teacher →"}
        </Link>
      </main>
    </div>
  );
}
