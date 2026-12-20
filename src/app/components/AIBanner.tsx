"use client";
// ─── AI for kids banner (Dec 2026) — for parents who aren't signed in ─────────
// Same navy + gold as the brochure banner. It only appears once AI for kids can
// actually be booked (the backend lists it in /api/slots?subjects=1), so it never
// advertises a class nobody can book. Shows the founding-family price while
// spots are left.

import Link from "next/link";
import { useEffect, useState } from "react";

const GOLD = "#C9A35F";
const KEY = "ai_for_kids";

// Levels, not numbered lessons (Dec 20 2026): families pay one lesson at a time and kids
// move up when they're ready. Full details on /ai-for-kids.
const LEVELS = [
  { icon: "🔍", en: "Think with AI: catch its mistakes and use it honestly at school", zh: "用 AI 思考：抓出 AI 的錯誤，在學校誠實使用" },
  { icon: "🛠️", en: "Build with AI: prompt well, make chatbots and small games", zh: "用 AI 創作：好好下指令，做聊天機器人和小遊戲" },
  { icon: "🚀", en: "Create and share: plan and build a project of their own", zh: "創作與分享：規劃並完成自己的作品" },
] as const;

type Founding = { price_twd: number; spots_left: number; spots_total: number; days: number };

export default function AIBanner({ locale }: { locale: string }) {
  const zh = locale === "zh";
  const [price, setPrice] = useState<number | null>(null);
  const [founding, setFounding] = useState<Founding | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list: { key: string; price_twd: number }[] = await fetch("/api/slots?subjects=1").then((r) => r.json());
        const ai = Array.isArray(list) ? list.find((s) => s.key === KEY) : undefined;
        if (!ai || !alive) return;
        setPrice(ai.price_twd);
        const areas: string[] = await fetch(`/api/slots?subject=${KEY}`).then((r) => r.json());
        if (!Array.isArray(areas) || !areas[0] || !alive) return;
        const d = await fetch(`/api/slots?${new URLSearchParams({ area: areas[0], days: "1", subject: KEY })}`).then((r) => r.json());
        if (alive && d?.subject === KEY) setFounding(d.founding ?? null);
      } catch { /* banner just stays hidden */ }
    })();
    return () => { alive = false; };
  }, []);

  if (price == null) return null;
  const months = founding ? Math.round(founding.days / 30) : 0;

  return (
    <section
      id="ai-for-kids"
      aria-label={zh ? "AI 兒童課程" : "AI for kids"}
      className="rounded-3xl overflow-hidden text-white"
      style={{ scrollMarginTop: "120px", background: "linear-gradient(160deg, #0b1a33 0%, #10264a 100%)", border: `1px solid ${GOLD}55` }}
    >
      <div className="p-6 sm:p-10 flex flex-col gap-7 max-w-3xl mx-auto">
        <header className="text-center">
          <p className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: GOLD }}>
            {zh ? "新課程 · 一對一 · 9–12 歲" : "New · 1-on-1 · Ages 9–12"}
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-black">
            <span style={{ color: GOLD }}>{zh ? "AI 兒童課程" : "AI for kids"}</span>
            {zh ? "，全英語授課" : ", taught in English"}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed">
            {zh ? "孩子學會在學校誠實使用 AI、檢查 AI 說的對不對，並用 AI 做出自己的小遊戲和小工具。由主修 AI / 機器學習的 Issac 親自教。"
                : "Your kid learns to use AI honestly for schoolwork, check what it says, and build games and tools with it. Taught by Issac, who majored in AI and machine learning."}
          </p>
        </header>

        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {LEVELS.map((x, i) => (
            <li key={x.en} className="rounded-2xl bg-white/5 border border-white/10 px-5 py-4 flex items-center gap-4">
              <span className="text-2xl" aria-hidden="true">{x.icon}</span>
              <p className="text-sm sm:text-base font-semibold text-slate-100">
                <span className="sr-only">{zh ? `第 ${i + 1} 階段：` : `Level ${i + 1}: `}</span>{zh ? x.zh : x.en}
              </p>
            </li>
          ))}
        </ol>

        <div className="text-center">
          {founding ? (
            <>
              <p className="font-black text-lg" style={{ color: GOLD }}>
                {zh ? `創始家庭價 NT$ ${founding.price_twd.toLocaleString()} / 堂（前 ${months} 個月）`
                    : `Founding families: NT$ ${founding.price_twd.toLocaleString()} / lesson for ${months} months`}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                {zh ? `原價 NT$ ${price.toLocaleString()}。只限前 ${founding.spots_total} 個家庭，還剩 ${founding.spots_left} 個名額。`
                    : `Normally NT$ ${price.toLocaleString()}. First ${founding.spots_total} families only: ${founding.spots_left} spot${founding.spots_left === 1 ? "" : "s"} left.`}
              </p>
            </>
          ) : (
            <p className="font-black text-lg" style={{ color: GOLD }}>
              NT$ {price.toLocaleString()} / {zh ? "堂（60 分鐘）" : "60-minute lesson"}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-300">
            {zh ? "每堂課分開付款，不需預購。" : "Pay one lesson at a time, nothing to buy in advance."}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href={`/book?subject=${KEY}`} className="rounded-2xl px-6 py-3 text-center text-sm font-black text-[#0b1a33] hover:opacity-90 transition-opacity" style={{ background: GOLD }}>
            {zh ? "預約 AI 課程" : "Book an AI lesson"}
          </Link>
          <Link href="/ai-for-kids" className="rounded-2xl px-6 py-3 text-center text-sm font-bold border border-white/30 hover:bg-white/10 transition-colors">
            {zh ? "看學習階段與教材" : "See levels & materials"}
          </Link>
          <a href="https://line.me/R/ti/p/@843yqhoa" target="_blank" rel="noopener noreferrer" className="rounded-2xl px-6 py-3 text-center text-sm font-bold bg-[#06C755] hover:bg-[#05b34c] transition-colors">
            {zh ? "LINE 詢問 @843yqhoa" : "Ask on LINE @843yqhoa"}
          </a>
        </div>
      </div>
    </section>
  );
}
