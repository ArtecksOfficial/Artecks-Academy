"use client";
// ─── AI for kids — what the class teaches (Dec 2026) ──────────────────────────
// Levels and materials, not a numbered list of lessons: families pay one lesson
// at a time and kids move up a level when they're ready. Price and founding spots
// come from the same API as the booking page, so they always match it.

import SiteHeader from "@/app/components/SiteHeader";
import Link from "next/link";
import { useEffect, useState } from "react";
import StarterPackCard from "./StarterPackCard";
import WorkbookCovers from "./WorkbookCovers";
import { useLanguage } from "@/lib/i18n/LanguageContext";

const KEY = "ai_for_kids";
const GOLD = "#A07C34";
const card = "rounded-3xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm";

type Founding = { price_twd: number; spots_left: number; spots_total: number; days: number };

const LEVELS = [
  {
    icon: "🔍",
    en: { name: "Think with AI", learns: "That AI predicts words and doesn't \"know\" things. Catching its mistakes. What counts as cheating at school. Using AI for hints and self-quizzes on real homework instead of answers.", can: "Check whether AI is right, use it honestly for schoolwork, and say \"I used AI for ___\"." },
    zh: { name: "用 AI 思考", learns: "了解 AI 是在預測文字，並不是真的「知道」；抓出 AI 的錯誤；什麼算抄襲；用真實的功課練習向 AI 要提示、讓 AI 出題考自己，而不是直接要答案。", can: "會檢查 AI 對不對，誠實地用 AI 做功課，並說清楚「我用 AI 做了 ___」。" },
  },
  {
    icon: "🛠️",
    en: { name: "Build with AI", learns: "Prompting well: clear instructions, examples, checking the result. Building a study-buddy chatbot and small games with AI. Finding and fixing what breaks.", can: "Make small working tools and games, and explain how they work." },
    zh: { name: "用 AI 創作", learns: "學會好好下指令：清楚的說明、舉例、檢查結果；用 AI 做學習小幫手聊天機器人和小遊戲；找出並修好壞掉的地方。", can: "做出能用的小工具和小遊戲，並說明它們怎麼運作。" },
  },
  {
    icon: "🚀",
    en: { name: "Create and share", learns: "Planning and building a bigger project of their own. Saving and sharing their work. The basics of how apps and websites fit together.", can: "Show family and friends a project they designed and built." },
    zh: { name: "創作與分享", learns: "規劃並完成自己的較大作品；儲存與分享作品；了解程式與網站的基本架構。", can: "向家人朋友展示自己設計並做出來的作品。" },
  },
] as const;

const EXPLORERS = [
  { en: "What AI is, and why it isn't a person", zh: "AI 是什麼，為什麼它不是真人" },
  { en: "How machines learn, by teaching a \"robot\" to tell cats from dogs", zh: "機器怎麼學習：教「機器人」分辨貓和狗" },
  { en: "Catching silly AI mistakes", zh: "抓出 AI 的可笑錯誤" },
  { en: "Keeping private things private, and asking a parent first", zh: "保護個人資料，使用前先問爸爸媽媽" },
  { en: "Making a story with AI, with your child deciding what to change", zh: "和 AI 一起編故事，由孩子決定要改哪裡" },
] as const;

export default function AiForKidsClient() {
  const { locale } = useLanguage();
  const zh = locale !== "en";
  const [age, setAge] = useState<"young" | "older">("young");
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
      } catch { /* price rows just stay hidden */ }
    })();
    return () => { alive = false; };
  }, []);

  const months = founding ? Math.round(founding.days / 30) : 0;
  const rows: [string, string][] = [
    [zh ? "上課" : "Lessons", zh ? "一對一，60 分鐘，每週一堂" : "1-on-1, 60 minutes, once a week"],
    [zh ? "地點" : "Where", zh ? "林口，實體上課" : "In person in Linkou"],
    ...(price != null ? [[zh ? "費用" : "Price", zh ? `每堂 NT$ ${price.toLocaleString()}` : `NT$ ${price.toLocaleString()} per lesson`] as [string, string]] : []),
    ...(founding ? [[zh ? "創始家庭優惠" : "Founding families", zh
      ? `前 ${founding.spots_total} 個家庭前 ${months} 個月每堂 NT$ ${founding.price_twd.toLocaleString()}（還剩 ${founding.spots_left} 個名額）`
      : `First ${founding.spots_total} families pay NT$ ${founding.price_twd.toLocaleString()} per lesson for ${months} months (${founding.spots_left} left)`] as [string, string]] : []),
    [zh ? "付款" : "Payment", zh ? "一堂一堂付，不需預購。課前以 LINE Pay、信用卡或 ATM 付款" : "One lesson at a time, nothing to buy in advance. LINE Pay, card or ATM before class"],
    [zh ? "取消" : "Cancelling", zh ? "12 小時前取消免費；之後取消收半價" : "Free 12+ hours ahead; a later cancel is charged half"],
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />
      <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: GOLD }}>
            {zh ? "一對一 · 5–12 歲 · 全英語" : "1-on-1 · Ages 5–12 · In English"}
          </p>
          <h1 className="mt-2 font-serif-tc text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
            {zh ? "AI 兒童課程：用 AI 思考與創作" : "AI for kids: Think & Build with AI"}
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-3 leading-relaxed">
            {zh ? "孩子學會誠實使用 AI、檢查 AI 說的對不對，並做出自己的小遊戲。"
                : "Your child learns to use AI honestly, check what it says, and build games of their own."}
          </p>
          <div className="mt-4 border-l-4 border-[#FFD43B] pl-3.5">
            <p className="text-base sm:text-lg font-black text-[#13223F]">
              {zh ? "林口正在成為 AI 重鎮，您的孩子準備好了嗎？" : "Linkou is becoming an AI hub. Is your child ready for it?"}
            </p>
            <p className="mt-0.5 text-sm text-gray-600">
              {zh ? "新北市正在林口打造「國際 AI+ 智慧園區」。" : "New Taipei City is building an international AI and smart-tech park right here in Linkou."}
            </p>
          </div>
        </div>

        <StarterPackCard zh={zh} />

        <WorkbookCovers zh={zh} />

        <section className={card}>
          <h2 className="text-lg font-black text-gray-900">{zh ? "孩子會學什麼？" : "What will my child learn?"}</h2>
          <div role="group" aria-label={zh ? "孩子的年齡" : "Your child's age"} className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1">
            {([["young", zh ? "5–8 歲" : "Ages 5–8"], ["older", zh ? "9–12 歲" : "Ages 9–12"]] as const).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={age === k} onClick={() => setAge(k)}
                className={`rounded-xl py-2.5 text-sm font-bold transition-colors ${age === k ? "bg-[#13223F] text-white" : "text-gray-600 hover:text-gray-900"}`}>
                {label}
              </button>
            ))}
          </div>
          {age === "young" ? (
            <>
              <p className="mt-4 text-sm text-gray-700">
                {zh ? "聊天、玩遊戲、畫畫，由老師負責打字。" : "Talking, games and drawing. The teacher does the typing."}
              </p>
              <ul className="mt-3 flex flex-col gap-2.5 text-sm text-gray-800">
                {EXPLORERS.map((x) => (
                  <li key={x.en} className="flex gap-2.5"><span aria-hidden="true" className="font-black" style={{ color: GOLD }}>✓</span>{zh ? x.zh : x.en}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="mt-4 text-sm text-gray-700">
                {zh ? "先練思考，再動手做。孩子準備好了就升級，不是上滿幾堂課才升。孩子的提問紀錄、抓到的 AI 錯誤和修正都會給您看。" : "Thinking first, then building. Your child moves up when they're ready, not after a set number of lessons. You see their prompts, the AI mistakes they caught and what they fixed."}
              </p>
              <ol className="mt-3 flex flex-col gap-2.5">
                {LEVELS.map((lv) => {
                  const t = zh ? lv.zh : lv.en;
                  return (
                    <li key={lv.en.name} className="flex gap-3 rounded-2xl bg-gray-50 px-4 py-3.5">
                      <span aria-hidden="true" className="text-xl">{lv.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black text-gray-900">{t.name}</p>
                        <p className="mt-0.5 text-sm text-gray-700">{t.can}</p>
                        <details className="mt-1.5 text-sm text-gray-600">
                          <summary className="cursor-pointer font-bold" style={{ color: GOLD }}>{zh ? "學習內容" : "What they learn"}</summary>
                          <p className="mt-1">{t.learns}</p>
                        </details>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </section>

        <section className={card}>
          <h2 className="text-lg font-black text-gray-900">{zh ? "上課方式" : "How it works"}</h2>
          <dl className="mt-3 divide-y divide-gray-100">
            {rows.map(([k, v]) => (
              <div key={k} className="py-2.5 grid grid-cols-[5.5rem_1fr] sm:grid-cols-[8rem_1fr] gap-3 text-sm">
                <dt className="font-bold text-gray-500">{k}</dt>
                <dd className="text-gray-900">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-gray-500">
            {zh ? "每堂課結束後，您會在 LINE 收到一句話：孩子現在會做什麼。" : "After every lesson you get one line on LINE: what your child can now do."}
          </p>
        </section>

        <section className={card}>
          <h2 className="text-lg font-black text-gray-900">{zh ? "老師：張恩澤 Issac Chang" : "Your teacher: Issac Chang"}</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-gray-700 list-disc pl-5">
            <li>{zh ? "在國外主修 AI 與機器學習" : "Majored in AI and machine learning abroad"}</li>
            <li>{zh ? "目前以英文在林口教孩子西洋棋（西洋棋也需要大量的邏輯、推理和策略）" : "Already teaches Linkou children chess (which requires lots of logic, reasoning, and strategy also) in English"}</li>
          </ul>
        </section>

        <details className={`${card} group`}>
          <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-black text-gray-900 [&::-webkit-details-marker]:hidden">
            {zh ? "教材與作業" : "Materials and homework"}
            <span aria-hidden="true" className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-gray-700 list-disc pl-5">
            <li>{zh ? "練習本：依孩子的年齡和英文程度挑選，可以直接寫在上面。透過我們購買，AI 入門組合已包含一本。" : "Workbook: chosen for your child's age and English level, and theirs to write in. Bought through us, or included in the AI Starter Pack."}</li>
            <li>{zh ? "課本：老師上課時和孩子一起讀，不需購買。" : "Textbook: the teacher reads from it with your child in class. You don't need to buy it."}</li>
            <li>{zh ? "Artecks 課堂單：提問紀錄、「我抓到的 AI 錯誤」、小作業單，每堂課後給您看。" : "Artecks lesson sheets: a prompt log, \"AI mistakes I caught\" and a short homework sheet, which you see after each lesson."}</li>
            <li>{zh ? "上課時孩子使用老師的筆電和 AI 帳號。" : "In class, your child uses the teacher's laptop and AI account."}</li>
            <li>{zh ? "如果希望孩子在家繼續做，也可以帶自己的筆電或平板。" : "Optional: their own laptop or tablet, if you'd like them to keep building at home."}</li>
            <li>{zh ? "作業：每堂課後約 10 分鐘，例如再找出一個 AI 的錯誤。" : "Homework: about 10 minutes after each lesson, for example finding one more AI mistake."}</li>
          </ul>
        </details>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link href={`/book?subject=${KEY}`} className="rounded-2xl bg-[#13223F] hover:bg-[#1C3157] text-white text-sm font-bold px-5 py-3 text-center">
            {zh ? "預約 AI 課程" : "Book an AI lesson"}
          </Link>
          <a href="https://line.me/R/ti/p/@843yqhoa" target="_blank" rel="noopener noreferrer" className="rounded-2xl px-5 py-3 text-center text-sm font-bold text-white bg-[#06C755] hover:bg-[#05b34c] transition-colors">
            {zh ? "LINE 詢問 @843yqhoa" : "Ask on LINE @843yqhoa"}
          </a>
        </div>
      </main>
    </div>
  );
}
