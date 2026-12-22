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
    [zh ? "年齡" : "Ages", zh ? "6–12 歲" : "6–12"],
    [zh ? "上課方式" : "Format", zh ? "一對一，60 分鐘，林口實體上課" : "1-on-1, 60 minutes, in person in Linkou"],
    [zh ? "語言" : "Language", zh ? "英文" : "English"],
    [zh ? "上課頻率" : "Schedule", zh ? "每週一堂。每堂課分開付款，不需預購" : "One lesson a week. Pay one lesson at a time, nothing to buy in advance"],
    ...(price != null ? [[zh ? "費用" : "Price", zh ? `每堂 NT$ ${price.toLocaleString()}` : `NT$ ${price.toLocaleString()} per lesson`] as [string, string]] : []),
    ...(founding ? [[zh ? "創始家庭優惠" : "Founding families", zh
      ? `前 ${founding.spots_total} 個家庭前 ${months} 個月每堂 NT$ ${founding.price_twd.toLocaleString()}（還剩 ${founding.spots_left} 個名額）`
      : `First ${founding.spots_total} families pay NT$ ${founding.price_twd.toLocaleString()} per lesson for ${months} months (${founding.spots_left} left)`] as [string, string]] : []),
    [zh ? "付款" : "Payment", zh ? "每堂課前以 LINE Pay、信用卡或 ATM 付款" : "LINE Pay, card or ATM before each lesson"],
    [zh ? "取消" : "Cancelling", zh ? "12 小時前取消免費；之後取消收半價" : "Free 12+ hours ahead; a later cancel is charged half"],
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />
      <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: GOLD }}>
            {zh ? "一對一 · 6–12 歲 · 全英語" : "1-on-1 · Ages 6–12 · In English"}
          </p>
          <h1 className="mt-2 font-serif-tc text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
            {zh ? "AI 兒童課程：用 AI 思考與創作" : "AI for kids: Think & Build with AI"}
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-3 leading-relaxed">
            {zh ? "孩子學會誠實地用 AI 做功課、檢查 AI 說的對不對，並用 AI 做出自己的小遊戲和小工具，全程英文。"
                : "Your child learns to use AI honestly for schoolwork, checks what it says, and builds games and tools of their own with it, all in English."}
          </p>
        </div>

        <StarterPackCard zh={zh} />

        <WorkbookCovers zh={zh} />

        <section className={card}>
          <h2 className="text-sm font-black text-gray-900">{zh ? "上課方式" : "How it works"}</h2>
          <dl className="mt-3 divide-y divide-gray-100">
            {rows.map(([k, v]) => (
              <div key={k} className="py-2.5 grid grid-cols-[8rem_1fr] gap-3 text-sm">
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
          <h2 className="text-sm font-black text-gray-900">{zh ? "6–8 歲：AI 小探險家" : "Ages 6–8: AI Explorers"}</h2>
          <p className="mt-1 text-sm text-gray-600">
            {zh ? "多聊天、玩遊戲和畫畫，由老師負責打字。孩子會了解 AI 是人做出來的工具，也會出錯，並學會安全使用。"
                : "Lots of talking, games and drawing, and the teacher does the typing. Your child learns that AI is a tool made by people, that it can be wrong, and how to stay safe with it."}
          </p>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-gray-700 list-disc pl-5">
            {EXPLORERS.map((x) => <li key={x.en}>{zh ? x.zh : x.en}</li>)}
          </ul>
        </section>

        <section className={card}>
          <h2 className="text-sm font-black text-gray-900">{zh ? "9–12 歲：學習階段" : "Ages 9–12: Levels"}</h2>
          <p className="mt-1 text-sm text-gray-600">
            {zh ? "先練思考，再動手做。孩子的提問紀錄、抓到的 AI 錯誤和修正都會給您看。孩子準備好了就升級，不是上滿幾堂課才升。"
                : "Thinking first, building second. You see your child's prompts, the AI mistakes they caught and what they fixed. Your child moves up when they're ready, not after a set number of lessons."}
          </p>
          <ol className="mt-4 flex flex-col gap-3">
            {LEVELS.map((lv, i) => {
              const t = zh ? lv.zh : lv.en;
              return (
                <li key={lv.en.name} className="rounded-2xl bg-gray-50 px-4 py-4">
                  <p className="text-sm font-black text-gray-900">
                    <span aria-hidden="true">{lv.icon} </span>{zh ? `第 ${i + 1} 階段：` : `Level ${i + 1}: `}{t.name}
                  </p>
                  <p className="mt-1.5 text-sm text-gray-700">{t.learns}</p>
                  <p className="mt-1.5 text-sm font-semibold" style={{ color: GOLD }}>
                    {zh ? "學完會：" : "After this level: "}{t.can}
                  </p>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-gray-500">
            {zh ? "每堂課後約 10 分鐘的小作業，例如再找出一個 AI 的錯誤。" : "Homework after each lesson takes about 10 minutes, for example finding one more AI mistake."}
          </p>
        </section>

        <section className={card}>
          <h2 className="text-sm font-black text-gray-900">{zh ? "教材" : "Materials"}</h2>
          <p className="mt-1 text-sm text-gray-600">
            {zh ? "和西洋棋課一樣，AI 課使用練習本加上 Artecks 課堂單。" : "Like our chess classes, the AI class uses a workbook plus Artecks lesson sheets."}
          </p>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-gray-700 list-disc pl-5">
            <li>{zh ? "練習本：依孩子的年齡和英文程度挑選，可以直接寫在上面。透過我們購買，AI 入門組合已包含一本。" : "Workbook: chosen for your child's age and English level, and theirs to write in. Bought through us, or included in the AI Starter Pack."}</li>
            <li>{zh ? "課本：老師上課時和孩子一起讀，不需購買。" : "Textbook: the teacher reads from it with your child in class. You don't need to buy it."}</li>
            <li>{zh ? "Artecks 課堂單：提問紀錄、「我抓到的 AI 錯誤」、小作業單，每堂課後給您看。" : "Artecks lesson sheets: a prompt log, \"AI mistakes I caught\" and a short homework sheet, which you see after each lesson."}</li>
            <li>{zh ? "上課時孩子使用老師的筆電和 AI 帳號。" : "In class, your child uses the teacher's laptop and AI account."}</li>
            <li>{zh ? "如果希望孩子在家繼續做，也可以帶自己的筆電或平板。" : "Optional: their own laptop or tablet, if you'd like them to keep building at home."}</li>
          </ul>
        </section>

        <section className={card}>
          <h2 className="text-sm font-black text-gray-900">{zh ? "老師：張恩澤 Issac Chang" : "Your teacher: Issac Chang"}</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-gray-700 list-disc pl-5">
            <li>{zh ? "在國外主修 AI 與機器學習" : "Majored in AI and machine learning abroad"}</li>
            <li>{zh ? "目前以英文在林口教孩子西洋棋（西洋棋也需要大量的邏輯、推理和策略）" : "Already teaches Linkou children chess (which requires lots of logic, reasoning, and strategy also) in English"}</li>
          </ul>
        </section>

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
