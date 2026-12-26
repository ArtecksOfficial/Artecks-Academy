// ─── /about: "Our courses" — opened by the first banner and the footer ───
// Public page. Adult classes don't exist yet: this page only asks grown-ups what
// they would like to learn, so don't write that adult classes are available.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Hammer, Lightbulb, MessageCircle, MessagesSquare } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import L from "@/app/components/L";
import { OPERATOR } from "@/lib/legal/operator";

export const metadata: Metadata = {
  title: "Our courses — Artecks Academy",
  description: "Chess and AI classes for kids, taught 100% in English in Linkou. See our courses and why families choose Artecks Academy.",
};

const LINE_URL = `https://line.me/R/ti/p/${encodeURIComponent(OPERATOR.line)}`;

const WEF_URL = "https://www.weforum.org/publications/the-future-of-jobs-report-2025/in-full/3-skills-outlook/";

const WHY = [
  { icon: Lightbulb, en: "7 in 10 employers say analytical thinking is essential", zh: "每 10 家企業，就有 7 家認為分析思考能力不可或缺",
    den: "Here, your child solves problems and explains why.",
    dzh: "在這裡，孩子動腦解決問題，也要說出為什麼。" },
  { icon: Hammer, en: "39% of job skills are expected to change by 2030", zh: "到 2030 年，預計 39% 的工作核心技能將會改變",
    den: "Memorizing won't keep up. Your child learns to build things and figure them out.",
    dzh: "光靠背誦跟不上變化。孩子要學會動手做、自己找出方法。" },
  { icon: MessagesSquare, en: "100% taught in English", zh: "100% 英語授課",
    den: "Your child uses English for the whole lesson, not just studies it.",
    dzh: "整堂課都在用英文，而不只是學英文。" },
];

const FACTS = [
  { en: "40+ students taught", zh: "已教過 40 多位學員" },
  { en: "Founder: 2024 national chess open champion", zh: "創辦人：2024 年西洋棋全國公開組冠軍" },
  { en: "Founder majored in AI and machine learning abroad", zh: "創辦人在國外主修 AI 與機器學習" },
  { en: "An update on LINE after every lesson", zh: "每堂課後都會在 LINE 上收到學習回報" },
];

const SUBJECTS = [
  { href: "/#chess-lessons", en: "Chess", zh: "西洋棋", den: "Lessons and prices", dzh: "課程與價格" },
  { href: "/ai-for-kids", en: "AI for kids", zh: "AI 兒童課程", den: "See the class", dzh: "看課程內容" },
];

export default function Page() {
  return (
    <div className="min-h-screen bg-[#F6F4EF]">
      <SiteHeader />
      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        <h1 id="courses" className="font-serif-tc text-3xl sm:text-4xl font-black text-[#13223F]"><L en="Our courses" zh="我們的課程" /></h1>

        <nav aria-labelledby="courses" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SUBJECTS.map((s) => (
            <Link key={s.href} href={s.href} className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2DDD2] bg-white p-5 shadow-sm transition-colors hover:border-[#C49A4A]">
              <span>
                <span className="block font-black text-[#13223F]"><L en={s.en} zh={s.zh} /></span>
                <span className="mt-0.5 block text-sm text-[#5B6478]"><L en={s.den} zh={s.dzh} /></span>
              </span>
              <ArrowRight size={18} className="shrink-0 text-[#A07C34]" aria-hidden />
            </Link>
          ))}
        </nav>

        <section aria-labelledby="why" className="mt-3 flex flex-col gap-3">
          <h2 id="why" className="mb-1 font-serif-tc text-2xl font-black text-[#13223F]"><L en="Why Artecks?" zh="為什麼選擇 Artecks？" /></h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {WHY.map(({ icon: Icon, ...w }) => (
              <li key={w.en} className="rounded-3xl bg-white border border-[#E2DDD2] p-6 shadow-sm">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0E1E3A] text-[#E7C98A]"><Icon size={21} aria-hidden /></span>
                <h3 className="mt-4 text-lg font-black leading-snug text-[#13223F]"><L en={w.en} zh={w.zh} /></h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5B6478]"><L en={w.den} zh={w.dzh} /></p>
              </li>
            ))}
          </ul>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {FACTS.map((f) => (
              <li key={f.en} className="rounded-2xl bg-white border border-[#E2DDD2] p-4 text-sm font-bold leading-snug text-[#13223F] shadow-sm"><L en={f.en} zh={f.zh} /></li>
            ))}
          </ul>
          <a href={WEF_URL} target="_blank" rel="noopener noreferrer" className="w-fit text-xs text-[#5B6478] underline underline-offset-2 hover:text-[#13223F]">
            <L en="Source: World Economic Forum, Future of Jobs Report 2025" zh="資料來源：世界經濟論壇《2025 年未來就業報告》" />
          </a>
        </section>

        <section className="mt-3 rounded-3xl bg-[#0E1E3A] p-6 sm:p-8 text-white flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="adults">
          <h2 id="adults" className="text-lg sm:text-xl font-black leading-snug">
            <L en="Learning as an adult? Tell us what you'd like to learn." zh="大人也想學點什麼嗎？歡迎告訴我們您想學的主題。" />
          </h2>
          <a href={LINE_URL} target="_blank" rel="noopener noreferrer"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-[#E7C98A] px-6 py-3 text-sm font-bold text-[#0E1E3A] hover:bg-[#f0d9a5] transition-colors">
            <MessageCircle size={16} aria-hidden /> <L en={`Message us on LINE ${OPERATOR.line}`} zh={`用 LINE 告訴我們 ${OPERATOR.line}`} />
          </a>
        </section>
      </main>
    </div>
  );
}
