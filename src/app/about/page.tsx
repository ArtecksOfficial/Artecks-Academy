// ─── /about: "What we believe" — opened by the first banner and the footer ───
// Public page. Adult classes don't exist yet: this page only asks grown-ups what
// they would like to learn, so don't write that adult classes are available.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Hammer, Lightbulb, MessageCircle, MessagesSquare } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import L from "@/app/components/L";
import { OPERATOR } from "@/lib/legal/operator";

export const metadata: Metadata = {
  title: "What we believe — Artecks Academy",
  description: "Think for yourself, make something of your own, and use English for real. What Artecks Academy in Linkou believes about learning.",
};

const LINE_URL = `https://line.me/R/ti/p/${encodeURIComponent(OPERATOR.line)}`;

const BELIEFS = [
  { icon: Lightbulb, en: "Think for yourself", zh: "獨立思考",
    den: "Ask questions and find your own answers, not just memorize them.",
    dzh: "勇於提問，自己找出答案，而不只是把答案背下來。" },
  { icon: Hammer, en: "Make something of your own", zh: "做出自己的作品",
    den: "Every subject should lead to something you can do or show.",
    dzh: "不管學什麼，最後都要能實際做出來，或展示給別人看。" },
  { icon: MessagesSquare, en: "Use English for real", zh: "真正把英文用出來",
    den: "Learn through it, not just about it.",
    dzh: "用英文來學習，而不只是學英文。" },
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
        <header>
          <p className="text-xs font-bold tracking-[0.12em] text-[#8A6830]"><L en="Artecks Academy · Linkou" zh="Artecks Academy · 林口" /></p>
          <h1 className="mt-1 font-serif-tc text-3xl sm:text-4xl font-black text-[#13223F]"><L en="What we believe" zh="我們的理念" /></h1>
        </header>

        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {BELIEFS.map(({ icon: Icon, ...b }) => (
            <li key={b.en} className="rounded-3xl bg-white border border-[#E2DDD2] p-6 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0E1E3A] text-[#E7C98A]"><Icon size={21} aria-hidden /></span>
              <h2 className="mt-4 text-lg font-black text-[#13223F]"><L en={b.en} zh={b.zh} /></h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5B6478]"><L en={b.den} zh={b.dzh} /></p>
            </li>
          ))}
        </ul>

        <nav aria-labelledby="subjects">
          <h2 id="subjects" className="mt-3 text-lg font-black text-[#13223F]"><L en="Start with chess or AI" zh="從西洋棋或 AI 開始" /></h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SUBJECTS.map((s) => (
              <Link key={s.href} href={s.href} className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2DDD2] bg-white p-5 shadow-sm transition-colors hover:border-[#C49A4A]">
                <span>
                  <span className="block font-black text-[#13223F]"><L en={s.en} zh={s.zh} /></span>
                  <span className="mt-0.5 block text-sm text-[#5B6478]"><L en={s.den} zh={s.dzh} /></span>
                </span>
                <ArrowRight size={18} className="shrink-0 text-[#A07C34]" aria-hidden />
              </Link>
            ))}
          </div>
        </nav>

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
