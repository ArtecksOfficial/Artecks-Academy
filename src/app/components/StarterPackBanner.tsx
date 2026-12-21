"use client";
// ─── AI Starter Pack banner ──────────────────────────────────────────────────
// One offer, few words, one button; the whole banner opens the details. Shown on
// the dashboard (with the family's own coin progress) and the guest homepage.

import Link from "next/link";
import { useEffect, useState } from "react";
import CoinIcon from "./CoinIcon";
import { aiClassOpen, packProgress, STARTER_PACK, type PackKid } from "@/lib/starter-pack";

export default function StarterPackBanner({ zh, kids = [] }: { zh: boolean; kids?: PackKid[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    aiClassOpen().then((ok) => { if (alive) setOpen(ok); });
    return () => { alive = false; };
  }, []);
  if (!open) return null;

  const progress = packProgress(kids, zh);
  const price = `NT$${STARTER_PACK.price_twd.toLocaleString("en-US")}`;

  return (
    <Link href="/ai-for-kids#starter-pack"
      className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl bg-[#FFD43B] text-[#13223F] shadow-sm">
      <div className="min-w-0 flex-1 p-5 sm:p-8">
        <p className="text-xs font-bold">{zh ? "AI 兒童課程 · 9–12 歲" : "AI for kids · Ages 9–12"}</p>
        <h2 className="mt-1 text-2xl sm:text-4xl font-black leading-tight">{zh ? "AI 入門組合" : "AI Starter Pack"}</h2>
        <p className="mt-1.5 text-sm sm:text-lg font-semibold">
          {zh ? "第一堂 AI 課＋練習本" : "First AI lesson + workbook"} <b className="whitespace-nowrap font-black">{price}</b>
        </p>
        <p className="mt-1.5 text-xs sm:text-sm font-semibold">
          {progress ?? (zh ? `累積 ${STARTER_PACK.coins} 金幣即可解鎖` : `Reach ${STARTER_PACK.coins} coins to unlock it`)}
        </p>
        <span className="mt-4 inline-block rounded-full bg-[#13223F] px-5 py-2.5 text-sm font-bold text-white group-hover:bg-[#1C3157]">
          {zh ? "看看內容" : "See what's inside"}
        </span>
      </div>
      <Robot className="h-36 w-28 shrink-0 self-end sm:h-52 sm:w-60" />
    </Link>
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
