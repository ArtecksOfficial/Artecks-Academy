// ─── /teach: "Teach with us" — recruiting part-time teachers in Linkou (Dec 2026) ───
// Public page. The form at the bottom posts to /api/teacher-applications (Django
// TeacherApplication); the owner gets a LINE + email. Hired teachers then create their
// coach profile at /teach/profile.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BookOpen, CheckCircle2, MessageCircle, ShieldCheck } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import L from "@/app/components/L";
import { OPERATOR } from "@/lib/legal/operator";
import TeacherApplicationForm from "./TeacherApplicationForm";

export const metadata: Metadata = {
  title: "Teach with us — Artecks Academy",
  description: "Teach kids in English, part-time, in Linkou. Chess, English writing, AI and more, taught fully in English.",
};

const card = "rounded-3xl bg-white border border-[#E2DDD2] p-6 sm:p-8 shadow-sm";
const h2 = "text-lg font-black text-[#13223F]";
const LINE_URL = `https://line.me/R/ti/p/${encodeURIComponent(OPERATOR.line)}`;

function Item({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#A07C34]" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

const SUBJECTS = [
  { en: "Chess", zh: "西洋棋",
    den: "Knowing how the pieces move is enough. We train you and give you the curriculum.",
    dzh: "只要會基本走法就可以，我們會培訓你並提供完整教材。" },
  { en: "Math in English", zh: "英文數學", den: "Elementary level.", dzh: "國小程度。" },
  { en: "AI for kids", zh: "AI 兒童課程", den: "What AI is and how to use it safely, through hands-on projects.",
    dzh: "透過動手做的專題，認識 AI 並學會安全使用。" },
  { en: "Other subjects welcome", zh: "其他科目也歡迎", den: "Science, coding, art…", dzh: "自然科學、程式、美術⋯" },
];

const STEPS = [
  { en: "Apply below", zh: "填寫下方申請表" },
  { en: "A short chat", zh: "簡短聊聊" },
  { en: "Meet in Linkou and teach one short paid demo lesson", zh: "在林口見面，試教一堂有支薪的短課" },
  { en: "Start teaching", zh: "開始上課" },
];

export default function Page() {
  return (
    <div className="min-h-screen bg-[#F6F4EF]">
      <SiteHeader />
      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A07C34]"><L en="Teach with us" zh="成為老師" /></p>
          <h1 className="mt-1 font-serif-tc text-3xl sm:text-4xl font-black text-[#13223F]">
            <L en="Teach kids in English — part-time, in Linkou" zh="在林口用英文教孩子 — 兼職老師招募" />
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#5B6478] max-w-2xl leading-relaxed">
            <L en="Artecks Academy runs small classes (2–4 kids) for elementary and middle-school children in Linkou: chess, English writing, AI and more, taught fully in English. Families book and pay through Artecks, so you can focus on teaching."
               zh="Artecks Academy 在林口為國小、國中孩子開設小班課程（每班 2–4 人）：西洋棋、英文寫作、AI 等多元課程，全程以英文授課。家長透過 Artecks 預約與付款，你只要專心教學。" />
          </p>
          <a href="#apply" className="mt-5 inline-block rounded-xl bg-[#C49A4A] px-6 py-3 text-sm font-black text-[#0E1E3A] hover:bg-[#D4AE63] transition-colors">
            <L en="Apply now" zh="立即申請" />
          </a>
        </header>

        <section className={card} aria-labelledby="subjects">
          <h2 id="subjects" className={h2}><L en="What you could teach" zh="可以教的科目" /></h2>
          <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUBJECTS.map((s) => (
              <li key={s.en} className="rounded-2xl bg-[#F6F4EF] border border-[#E2DDD2] p-4">
                <p className="flex items-center gap-2 font-black text-[#13223F]"><BookOpen size={16} className="text-[#A07C34]" aria-hidden /><L en={s.en} zh={s.zh} /></p>
                <p className="mt-1.5 text-sm text-gray-600 leading-relaxed"><L en={s.den} zh={s.dzh} /></p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className={card} aria-labelledby="handle">
            <h2 id="handle" className={h2}><L en="What we handle" zh="我們負責" /></h2>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm text-gray-700">
              <Item><L en="Finding students" zh="招生" /></Item>
              <Item><L en="Lesson plans and materials" zh="課程規劃與教材" /></Item>
              <Item><L en="All parent communication" zh="所有家長溝通" /></Item>
              <Item><L en="Payments" zh="收費" /></Item>
            </ul>
          </section>

          <section className={card} aria-labelledby="pay">
            <h2 id="pay" className={h2}><L en="Pay" zh="薪資" /></h2>
            <p className="mt-4 text-3xl font-black text-[#13223F]">NT$1,200–1,440</p>
            <p className="mt-1 text-sm text-gray-600"><L en="about, per hour, for a full class" zh="滿班時，每小時約" /></p>
          </section>
        </div>

        <section className={card} aria-labelledby="req">
          <h2 id="req" className={h2}><L en="What we're looking for" zh="我們希望你" /></h2>
          <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-gray-700">
            <Item><L en="Fluent English" zh="英文流利" /></Item>
            <Item><L en="You enjoy working with kids" zh="喜歡和孩子相處" /></Item>
            <Item><L en="In person in Linkou: weekday afternoons/evenings or Saturdays" zh="可在林口實體授課：平日下午／晚上或週六" /></Item>
            <Item><L en="Legally able to work in Taiwan" zh="可合法在台灣工作" /></Item>
          </ul>
        </section>

        <section className={card} aria-labelledby="how">
          <h2 id="how" className={h2}><L en="How it works" zh="流程" /></h2>
          <ol className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
            {STEPS.map((s, i) => (
              <li key={s.en} className="rounded-2xl bg-[#F6F4EF] border border-[#E2DDD2] p-4 font-semibold text-[#13223F]">
                <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#13223F] text-xs font-black text-white">{i + 1}</span>
                <L en={s.en} zh={s.zh} />
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-3xl bg-[#0E1E3A] p-6 sm:p-8 text-white" aria-labelledby="trust">
          <h2 id="trust" className="flex items-center gap-2 text-lg font-black"><ShieldCheck size={20} className="text-[#E7C98A]" aria-hidden /><L en="Who you're applying to" zh="關於我們" /></h2>
          <p className="mt-3 text-sm text-[#C9D2E3] leading-relaxed">
            <L en={`Registered business: ${OPERATOR.legalName} (統一編號 ${OPERATOR.taxId}). We never ask applicants for any fee or deposit.`}
               zh={`登記商號：${OPERATOR.legalName}（統一編號 ${OPERATOR.taxId}）。我們絕不會向應徵者收取任何費用或押金。`} />
          </p>
          <p className="mt-3 text-sm text-[#C9D2E3]">
            <L en="Prefer to message us? Add us on LINE: " zh="想直接聊聊？加我們的 LINE：" />
            <a href={LINE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#E7C98A] hover:underline">
              <MessageCircle size={14} aria-hidden /> {OPERATOR.line}
            </a>
          </p>
        </section>

        <section id="apply" className={card} aria-labelledby="apply-title" style={{ scrollMarginTop: "120px" }}>
          <h2 id="apply-title" className={h2}><L en="Apply" zh="申請" /></h2>
          <p className="mt-1 text-xs text-gray-500"><L en="Fields marked * are required." zh="* 為必填。" /></p>
          <TeacherApplicationForm />
        </section>
      </main>
    </div>
  );
}
