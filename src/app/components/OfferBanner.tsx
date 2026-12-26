"use client";
// ─── Banners: our courses, AI Starter Pack and chess lessons, taking turns ──
// Each one is short: one message, few words, one button; the whole banner is the
// link. "Our courses" (/about) always comes first. Shown on the dashboard (with the family's own coin progress) and the
// guest homepage. Changes every 7 seconds; stops while it is touched, hovered or
// focused, when paused, after an arrow is used, and for people who turned
// animations off. Arrows show on wide screens; phones and small tablets swipe.
// The AI slide only appears while the AI class can be booked.

import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import CoinIcon from "./CoinIcon";
import { useAuth } from "./AuthContext";
import { hasClaimed, loadPack, packBookUrl, packKid, type Pack } from "@/lib/starter-pack";

const INTERVAL_MS = 7000;

interface Slide { key: string; href: string; cls: string; btn: string; kicker: string; title: string; line: ReactNode; note?: string; cta: string; art: ReactNode;
  /** More words than the others: smaller type, and on phones the picture sits beside the button. */
  wordy?: boolean;
  /** The title in short sentences: a line may only break between them. */
  sentences?: string[] }

export default function OfferBanner({ zh, chessFirst = false }: { zh: boolean; chessFirst?: boolean }) {
  const { user, isLoading } = useAuth();
  const [pack, setPack] = useState<Pack | null | undefined>(undefined); // undefined = still checking
  const [page, setPage] = useState(0);
  const [held, setHeld] = useState(false);
  const [stopped, setStopped] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (isLoading) return;
    let alive = true;
    loadPack().then((p) => { if (alive) setPack(p); });
    return () => { alive = false; };
  }, [user, isLoading]);

  useEffect(() => {
    try { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setStopped(true); } catch { /* old browsers */ }
  }, []);

  const artCls = "h-36 w-28 shrink-0 self-end sm:h-52 sm:w-60";
  const closed = pack?.offer.claims_open === false; // then only families who claimed in time still see it
  const kid = pack ? packKid(closed ? pack.kids.filter(hasClaimed) : pack.kids) : null;
  const left = pack && kid ? pack.offer.coins - kid.coins : 0;
  // Families whose children have all had the pack don't need it advertised.
  const showPack = !!pack && !(closed && !kid) && !(pack.kids.length > 0 && !kid && pack.kids.some((k) => k.status === "used"));
  const offers: Slide[] = [
    ...(pack && showPack ? [{
      key: "ai", href: kid?.status === "ready" ? packBookUrl(kid) : "/ai-for-kids#starter-pack", cls: "bg-[#FFD43B] text-[#13223F]", btn: "bg-[#13223F] text-white",
      kicker: zh ? "AI 兒童課程 · 5–12 歲" : "AI for kids · Ages 5–12",
      title: zh ? "AI 入門組合" : "AI Starter Pack",
      line: <>{zh ? "第一堂 AI 課＋練習本" : "First AI lesson + workbook"} <b className="whitespace-nowrap font-black">NT${(kid?.price_twd ?? pack.offer.price_twd).toLocaleString("en-US")}</b></>,
      note: !kid ? (zh ? `累積 ${pack.offer.coins} 金幣即可解鎖` : `Reach ${pack.offer.coins} coins to unlock it`)
        : kid.status === "ready" ? (zh ? `📅 可以為 ${kid.name} 選擇第一堂課的時間了` : `📅 Pick a time for ${kid.name}'s first lesson`)
        : kid.status === "claimed" ? (zh ? `✓ 已為 ${kid.name} 領取，我們會用 LINE 通知您` : `✓ Claimed for ${kid.name}. We'll message you on LINE`)
        : kid.status === "unlocked" ? (zh ? `🎉 ${kid.name} 已解鎖！` : `🎉 ${kid.name} has unlocked it!`)
        : (zh ? `${kid.name} 有 ${kid.coins} 金幣，再 ${left} 金幣就能解鎖` : `${kid.name} has ${kid.coins} coins. ${left} more to unlock it`),
      cta: kid?.status === "ready" ? (zh ? "選擇上課時間" : "Pick a time") : kid?.status === "unlocked" ? (zh ? "立即領取" : "Claim it now") : (zh ? "看看內容" : "See what's inside"),
      art: <Robot className={artCls} />,
    }] : []),
    {
      key: "chess", href: "/book", cls: "bg-[#13223F] text-white", btn: "bg-[#FFD43B] text-[#13223F]",
      kicker: zh ? "西洋棋 · 5–12 歲" : "Chess · Ages 5–12",
      title: zh ? "全英語西洋棋課" : "Chess lessons in English",
      line: zh ? "一對一、一對二或小班" : "1-on-1, in pairs or small groups",
      note: zh ? "每堂課分開付款" : "Pay one lesson at a time",
      cta: zh ? "預約課程" : "Book a lesson",
      art: <Knight className={artCls} />,
    },
  ];
  if (chessFirst) offers.reverse();
  const aboutTitle = zh ? ["獨立思考。", "自信創造。", "用英文學習。"] : ["Think critically.", "Create confidently.", "Learn in English."];
  const slides: Slide[] = [{
    key: "about", href: "/about", cls: "bg-[#0E1E3A] text-white", btn: "bg-[#E7C98A] text-[#0E1E3A]", wordy: true,
    kicker: zh ? "Artecks Academy · 林口" : "Artecks Academy · Linkou",
    title: aboutTitle.join(zh ? "" : " "), sentences: aboutTitle,
    line: zh ? "生動有趣的全英語課程，培養真正用得上的能力，從西洋棋和 AI 開始。"
      : "Engaging English-taught classes that build real skills, starting with chess and AI.",
    cta: zh ? "探索課程" : "Explore our courses",
    art: <LearningTogether className="h-24 w-28 shrink-0 max-[389px]:h-20 max-[389px]:w-20 sm:h-52 sm:w-60" />,
  }, ...offers];
  const n = slides.length;
  const current = page % n;

  useEffect(() => {
    if (n < 2 || held || stopped) return;
    const id = window.setTimeout(() => setPage(current + 1), INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [n, current, held, stopped]);

  return (
    <section aria-roledescription="carousel" aria-label={zh ? "課程優惠" : "Classes and offers"} className={`relative ${pack === undefined ? "invisible" : ""}`}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)} onBlurCapture={() => setHeld(false)}
      onTouchStart={(e) => { setHeld(true); touchX.current = e.touches[0].clientX; }}
      onTouchCancel={() => { setHeld(false); touchX.current = null; }}
      onTouchEnd={(e) => {
        const dx = touchX.current === null ? 0 : e.changedTouches[0].clientX - touchX.current;
        touchX.current = null; setHeld(false);
        if (n > 1 && Math.abs(dx) > 40) setPage((current + (dx < 0 ? 1 : n - 1)) % n);
      }}>
      {/* Slides share one grid cell, so the banner keeps one height and nothing below it jumps. */}
      <div className="grid overflow-hidden rounded-3xl shadow-sm">
        {slides.map((s, i) => (
          <Link key={s.key} href={s.href} inert={i !== current}
            className={`group relative [grid-area:1/1] flex items-center justify-between gap-4 overflow-hidden transition-opacity duration-500 motion-reduce:transition-none ${s.cls} ${i === current ? "opacity-100" : "opacity-0"}`}>
            <div className={`min-w-0 flex-1 p-5 pb-9 sm:p-8 sm:pb-10 ${s.wordy ? "lg:pt-7" : ""} ${n > 1 ? "lg:pl-20" : ""}`}>
              <p className="text-xs font-bold">{s.kicker}</p>
              <h2 className={`mt-1 font-black ${s.wordy ? "text-balance text-xl leading-tight sm:text-2xl sm:leading-tight lg:text-[28px] lg:leading-[1.1]" : "text-2xl sm:text-4xl leading-tight"}`}>
                {s.sentences ? s.sentences.map((x) => <Fragment key={x}><span className="inline-block whitespace-nowrap">{x}</span>{zh ? "" : " "}</Fragment>) : s.title}
              </h2>
              <p className={`mt-1.5 font-semibold ${s.wordy ? "text-[13px] leading-snug sm:text-[15px]" : "text-sm sm:text-lg"}`}>{s.line}</p>
              {s.note && <p className="mt-1.5 text-xs sm:text-sm font-semibold">{s.note}</p>}
              <span className={`${s.wordy ? "mt-4 sm:mt-3" : "mt-4"} inline-block rounded-full px-5 py-2.5 text-sm font-bold group-hover:opacity-90 ${s.btn}`}>{s.cta}</span>
            </div>
            <span className={`self-end ${s.wordy ? "absolute bottom-0 right-2 sm:static" : ""} ${n > 1 ? "lg:mr-14" : ""}`}>{s.art}</span>
          </Link>
        ))}
      </div>

      {n > 1 && ([[-1, ChevronLeft, zh ? "上一則" : "Previous slide", "left-4"], [1, ChevronRight, zh ? "下一則" : "Next slide", "right-4"]] as const).map(([step, Icon, label, side]) => (
        <button key={step} type="button" aria-label={label} onClick={() => { setPage((current + step + n) % n); setStopped(true); }}
          className={`absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#13223F] shadow-md transition-colors hover:bg-[#F6F4EF] lg:flex ${side}`}>
          <Icon size={22} aria-hidden />
        </button>
      ))}

      {n > 1 && (
        <div className={`absolute inset-x-0 bottom-0.5 mx-auto flex w-fit items-center ${slides[current].key === "ai" ? "text-[#13223F]" : "text-white"}`}>
          {slides.map((s, i) => (
            <button key={s.key} type="button" onClick={() => setPage(i)} aria-label={s.title} aria-current={i === current} className="p-2.5">
              <span className={`block h-2 rounded-full bg-current transition-all ${i === current ? "w-6" : "w-2 opacity-50"}`} />
            </button>
          ))}
          <button type="button" onClick={() => setStopped(!stopped)} className="p-2"
            aria-label={stopped ? (zh ? "自動播放" : "Start changing slides") : (zh ? "暫停播放" : "Stop changing slides")}>
            {stopped ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
          </button>
        </div>
      )}
    </section>
  );
}

// A grown-up and a child looking at the same open book, with an idea between them.
function LearningTogether({ className }: { className: string }) {
  return (
    <span className={`relative block ${className}`} aria-hidden="true">
      <svg viewBox="0 0 200 180" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full">
        <circle cx="100" cy="150" r="96" fill="#1F3560" />
        {/* idea */}
        <path d="M112 20v-9M127 27l7-7M97 27l-7-7M133 42h9" fill="none" stroke="#E7C98A" strokeWidth="4" strokeLinecap="round" />
        <path d="M112 29a13 13 0 0 1 7 24v5h-14v-5a13 13 0 0 1 7-24z" fill="#E7C98A" />
        <path d="M107 63h10" stroke="#C49A4A" strokeWidth="4" strokeLinecap="round" />
        {/* grown-up */}
        <path d="M22 160v-30a30 30 0 0 1 30-30h12a30 30 0 0 1 30 30v30z" fill="#C49A4A" />
        <path d="M50 88h16v14a8 8 0 0 1-16 0z" fill="#D9A27C" />
        <circle cx="59" cy="70" r="23" fill="#EDBB96" />
        <path d="M35 74C31 46 45 38 60 38c17 0 27 12 23 29-12 0-21-4-27-11-4 8-11 12-17 13z" fill="#3B2A20" />
        <circle cx="61" cy="73" r="2.6" fill="#13223F" /><circle cx="76" cy="73" r="2.6" fill="#13223F" />
        <path d="M63 82q6 5 11 0" fill="none" stroke="#13223F" strokeWidth="2.6" strokeLinecap="round" />
        {/* child */}
        <path d="M118 160v-16a24 24 0 0 1 24-24h8a24 24 0 0 1 24 24v16z" fill="#F6F4EF" />
        <circle cx="166" cy="84" r="9" fill="#1A1512" />
        <circle cx="146" cy="100" r="21" fill="#F3C9A5" />
        <path d="M168 104c3-20-6-30-22-30s-25 11-22 26c10-1 17-5 21-11 5 7 13 13 23 15z" fill="#1A1512" />
        <circle cx="132" cy="104" r="2.5" fill="#13223F" /><circle cx="146" cy="104" r="2.5" fill="#13223F" />
        <path d="M134 111q5 5 10 0" fill="none" stroke="#13223F" strokeWidth="2.5" strokeLinecap="round" />
        {/* table and book */}
        <rect x="6" y="160" width="188" height="20" rx="5" fill="#A07C34" />
        <path d="M106 163c-14-9-32-10-48-6v-27c16-4 34-3 48 6z" fill="#FFFFFF" />
        <path d="M106 163c14-9 32-10 48-6v-27c-16-4-34-3-48 6z" fill="#E9DCC0" />
        <path d="M68 139c10-1 20 0 28 4M68 148c10-1 20 0 28 4M144 139c-10-1-20 0-28 4M144 148c-10-1-20 0-28 4" fill="none" stroke="#8F9DBB" strokeWidth="2.6" strokeLinecap="round" />
        {/* hands on the page */}
        <path d="M30 132q4 22 26 22" fill="none" stroke="#A9803A" strokeWidth="12" strokeLinecap="round" />
        <circle cx="60" cy="154" r="7" fill="#EDBB96" />
        <path d="M170 142q-2 13-14 14" fill="none" stroke="#DCE2EC" strokeWidth="10" strokeLinecap="round" />
        <circle cx="153" cy="156" r="6" fill="#F3C9A5" />
      </svg>
    </span>
  );
}

// A gold chess knight on a corner of a board.
function Knight({ className }: { className: string }) {
  return (
    <span className={`relative block ${className}`} aria-hidden="true">
      <svg viewBox="0 0 200 180" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full">
        <circle cx="100" cy="150" r="96" fill="#1F3560" />
        <path d="M20 160h160l14 20H6z" fill="#F6F4EF" />
        <path d="M52 160h32l-3 20H42zM116 160h32l10 20h-39z" fill="#2F5AA8" />
        <path d="M66 138C64 108 92 98 92 80C82 84 74 92 64 92C54 92 48 82 53 73L78 38L82 20L98 32C130 36 146 66 142 138Z" fill="#FFD43B" />
        <path d="M108 42C130 56 134 92 130 132" fill="none" stroke="#D99A00" strokeWidth="6" strokeLinecap="round" />
        <circle cx="86" cy="56" r="5" fill="#13223F" />
        <rect x="56" y="136" width="96" height="14" rx="6" fill="#D99A00" />
        <rect x="48" y="148" width="112" height="16" rx="7" fill="#FFD43B" />
      </svg>
    </span>
  );
}

// A small robot holding up an Academy coin.
function Robot({ className }: { className: string }) {
  return (
    <span className={`relative block ${className}`} aria-hidden="true">
      <svg viewBox="0 0 200 180" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full">
        <circle cx="100" cy="150" r="96" fill="#FFE27A" />
        <path d="M100 32V18" stroke="#13223F" strokeWidth="5" strokeLinecap="round" />
        <circle cx="100" cy="13" r="7" fill="#E4572E" />
        <rect x="52" y="32" width="96" height="70" rx="22" fill="#13223F" />
        <rect x="63" y="44" width="74" height="46" rx="14" fill="#F6F4EF" />
        <circle cx="84" cy="64" r="6" fill="#13223F" /><circle cx="116" cy="64" r="6" fill="#13223F" />
        <path d="M88 77q12 9 24 0" fill="none" stroke="#13223F" strokeWidth="4" strokeLinecap="round" />
        <path d="M62 122Q40 128 36 148" fill="none" stroke="#13223F" strokeWidth="13" strokeLinecap="round" />
        <path d="M140 122Q160 116 162 96" fill="none" stroke="#13223F" strokeWidth="13" strokeLinecap="round" />
        <path d="M64 180V126a18 18 0 0 1 18-18h36a18 18 0 0 1 18 18v54z" fill="#2F5AA8" />
        <rect x="80" y="126" width="40" height="28" rx="6" fill="#F6F4EF" />
        <text x="100" y="146" textAnchor="middle" fontSize="17" fontWeight="800" fill="#13223F">AI</text>
        <g transform="translate(134 48) scale(0.3)">
          <CoinIcon className="" />
        </g>
      </svg>
    </span>
  );
}
