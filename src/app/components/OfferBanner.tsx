"use client";
// ─── Offer banners: AI Starter Pack and chess lessons, taking turns ──────────
// Each one is short: one offer, few words, one button; the whole banner is the
// link. Shown on the dashboard (with the family's own coin progress) and the
// guest homepage. Changes every 7 seconds; stops while it is touched, hovered or
// focused, when paused, after an arrow is used, and for people who turned
// animations off. Arrows show on wide screens; phones and small tablets swipe.
// The AI slide only appears while the AI class can be booked.

import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import CoinIcon from "./CoinIcon";
import { useAuth } from "./AuthContext";
import { hasClaimed, loadPack, packBookUrl, packKid, type Pack } from "@/lib/starter-pack";

const INTERVAL_MS = 7000;

interface Slide { key: string; href: string; cls: string; btn: string; kicker: string; title: string; line: ReactNode; note: string; cta: string; art: ReactNode }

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
  const slides: Slide[] = [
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
  if (chessFirst) slides.reverse();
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
            className={`group [grid-area:1/1] flex items-center justify-between gap-4 overflow-hidden transition-opacity duration-500 motion-reduce:transition-none ${s.cls} ${i === current ? "opacity-100" : "opacity-0"}`}>
            <div className={`min-w-0 flex-1 p-5 pb-9 sm:p-8 sm:pb-10 ${n > 1 ? "lg:pl-20" : ""}`}>
              <p className="text-xs font-bold">{s.kicker}</p>
              <h2 className="mt-1 text-2xl sm:text-4xl font-black leading-tight">{s.title}</h2>
              <p className="mt-1.5 text-sm sm:text-lg font-semibold">{s.line}</p>
              <p className="mt-1.5 text-xs sm:text-sm font-semibold">{s.note}</p>
              <span className={`mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-bold group-hover:opacity-90 ${s.btn}`}>{s.cta}</span>
            </div>
            <span className={`self-end ${n > 1 ? "lg:mr-14" : ""}`}>{s.art}</span>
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
        <div className={`absolute inset-x-0 bottom-0.5 mx-auto flex w-fit items-center ${slides[current].key === "chess" ? "text-white" : "text-[#13223F]"}`}>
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
