"use client";
// ─── Family dashboard — each child's progress, plus classes left ─────────────
// One card per child: XP (this month, total, last 8 weeks), lessons taken,
// skills the coaches have worked on, the latest coach note, the next lesson
// and the child's own chess rating. Below: the class tracker for every package.

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, CalendarClock, Gift, Loader2, Package, Sparkles, Swords, Ticket, Trophy } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import StarterPackBanner from "@/app/components/StarterPackBanner";
import LineLoginButton from "@/app/components/LineLoginButton";
import PackageTracker, { TrackerPackage } from "@/app/components/PackageTracker";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import { getKidSession } from "@/lib/kid-mode";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { GEMS_ENABLED } from "@/lib/gems";
import { routes } from "@/lib/platform";
import { type LingoCounts } from "@/lib/lingo";
import { ReferralShare } from "@/app/components/Referral";
import { myReferral, type MyReferral } from "@/lib/referral";
import { PACKAGES_ENABLED } from "@/lib/features";

interface Lesson { booking_id: number; start: string; coach: string; title: string }
interface Kid {
  id: number; first_name: string; display_name: string; age: number;
  xp_total: number; xp_month: number;
  xp_weeks: { week_start: string; xp: number }[];
  xp_by_source: { lesson: number; bonus: number; chess: number; arena: number; homework?: number; lingo?: number };
  lessons_attended: number; lessons_this_month: number;
  last_lesson: Lesson | null; next_lesson: Lesson | null;
  skills: { tag: string; count: number }[];
  latest_note: (Lesson & { text: string; skill_tags: string[] }) | null;
  chess: { elo: number; best_elo: number; wins: number; losses: number; draws: number; last_played: string | null } | null;
}
interface Homework { id: number; title: string; details: string; due_date: string | null }
interface Dashboard { family: { gems: number; classes_left: number; active_packages: number; xp_coupon?: { step: number; percent: number }; active_coupons?: number }; kids: Kid[] }

const TZ = "Asia/Taipei";
const card = "rounded-3xl bg-white border border-[#E2DDD2] p-5 sm:p-6 shadow-sm";

export default function DashboardClient() {
  const { locale, t } = useLanguage();
  const zh = locale === "zh";
  const { user, isLoading } = useAuth();
  const [data, setData] = useState<Dashboard | null | "error">(null);
  const [tracker, setTracker] = useState<TrackerPackage[]>([]);
  const [kidMode, setKidMode] = useState(false);
  // Invite other parents (moved here from the old account page).
  const [referral, setReferral] = useState<MyReferral | null>(null);
  // Open homework per child (from the kids list), keyed by child id.
  const [homework, setHomework] = useState<Record<number, Homework[]>>({});
  // Each child's English word counts on Artecks Lingo, keyed by child id.
  const [words, setWords] = useState<Record<number, LingoCounts>>({});

  useEffect(() => {
    if (!user) return;
    if (getKidSession()) { setKidMode(true); return; }
    const h = { headers: authHeaders() };
    myReferral(authHeaders()).then(setReferral);
    fetch("/api/dashboard", h).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setData("error"));
    fetch("/api/students", h).then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!Array.isArray(d)) return;
        const map: Record<number, Homework[]> = {};
        for (const k of d) if (Array.isArray(k.homework)) map[k.id] = k.homework;
        setHomework(map);
      }).catch(() => {});
    fetch("/api/lingo/me", h).then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || !Array.isArray(d.students)) return;
        const map: Record<number, LingoCounts> = {};
        for (const s of d.students) if (s?.words) map[s.id] = s.words;
        setWords(map);
      }).catch(() => {});
    fetch("/api/packages/tracker", h).then((r) => (r.ok ? r.json() : null))
      .then((d) => setTracker(d && Array.isArray(d.packages) ? d.packages : [])).catch(() => {});
  }, [user]);

  const fmtDay = (iso: string) => new Intl.DateTimeFormat(zh ? "zh-TW" : "en-US", { timeZone: TZ, month: "short", day: "numeric", weekday: "short" }).format(new Date(iso));
  const fmtTime = (iso: string) => new Intl.DateTimeFormat(zh ? "zh-TW" : "en-US", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

  return (
    <div className="min-h-screen bg-[#F6F4EF]">
      <SiteHeader />
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        <div>
          <h1 className="font-serif-tc text-3xl font-black text-[#13223F]">{zh ? "學習總覽" : "Dashboard"}</h1>
          <p className="mt-1 text-sm text-gray-600">{zh ? "孩子的進步、上過的課，以及還剩幾堂。" : "How your kids are progressing, what they've covered, and how many classes are left."}</p>
        </div>

        {isLoading ? (
          <Loader2 className="animate-spin text-gray-300" />
        ) : !user ? (
          <section className={`${card} max-w-md flex flex-col gap-4`}>
            <p className="text-sm text-gray-700">{zh ? "登入後即可查看孩子的學習進度。" : "Log in to see your kids' progress."}</p>
            <LineLoginButton next="/dashboard" label={zh ? "使用 LINE 登入" : "Continue with LINE"} />
            <Link href="/login?next=/dashboard" className="text-center text-sm font-bold text-[#A07C34]">{zh ? "用 Email 登入" : "Log in with email"}</Link>
          </section>
        ) : kidMode ? (
          <p className={`${card} text-sm text-gray-700`}>
            {zh ? "這台裝置目前是兒童模式。家長輸入 PIN 離開後即可查看學習總覽。" : "This device is in Kid Mode. Parents can see the dashboard after leaving Kid Mode with their PIN."}
          </p>
        ) : data === null ? (
          <Loader2 className="animate-spin text-gray-300" />
        ) : data === "error" ? (
          <p role="alert" className={`${card} text-sm text-red-700`}>{zh ? "目前無法載入，請稍後再試。" : "We couldn't load this right now. Please try again in a moment."}</p>
        ) : (
          <>
            <StarterPackBanner zh={zh} kids={data.kids.map((k) => ({ name: k.first_name, age: k.age, coins: k.xp_total }))} />

            {/* Family at a glance */}
            <section className={`grid grid-cols-2 gap-3 ${PACKAGES_ENABLED ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
              {PACKAGES_ENABLED && <Tile icon={<Package size={15} />} label={zh ? "剩餘堂數" : "Classes left"} value={data.family.classes_left}
                hint={data.family.active_packages ? (zh ? `${data.family.active_packages} 組套票` : `${data.family.active_packages} active package${data.family.active_packages === 1 ? "" : "s"}`) : (zh ? "尚無套票" : "No package yet")}
                href={data.family.active_packages ? "#tracker" : "/packages"} />}
              <Tile icon={<BookOpen size={15} />} label={zh ? "本月上課" : "Lessons this month"} value={data.kids.reduce((n, k) => n + k.lessons_this_month, 0)} hint={zh ? "所有孩子" : "All kids"} />
              <Tile icon={<Sparkles size={15} />} label={zh ? "本月金幣" : "Coins this month"} value={data.kids.reduce((n, k) => n + k.xp_month, 0)} hint={zh ? "所有孩子" : "All kids"} href="/progress" />
              {((data.family.active_coupons ?? 0) > 0 || (data.family.xp_coupon?.step ?? 0) > 0) && (
              <Tile icon={<Ticket size={15} />} label={zh ? "商店折扣券" : "Store coupons"} value={data.family.active_coupons ?? 0}
                hint={zh ? "在 Artecks 商店使用" : "Use them at the Artecks Store"} href="https://store.artecks.com/coupons" />
              )}
            </section>

            {/* Referrals page: share link, NT$300 per class coupons (Dec 9 2026), older bars, My coupons */}
            <Link href="/referrals"
              className="flex items-center gap-2 rounded-2xl bg-[#FBF5E8] border border-[#E7C98A] px-4 py-3 text-sm font-bold text-[#13223F] hover:border-[#C49A4A] transition-colors">
              <Gift size={17} className="text-[#A07C34] flex-shrink-0" aria-hidden />
              {t("rbDashboardLink")}
            </Link>

            {data.kids.length === 0 ? (
              <section className={card}>
                <p className="text-sm text-gray-700">{zh ? "還沒有孩子的資料。孩子上過第一堂課後會自動出現，也可以自行新增。" : "No kids yet. A child appears here after their first lesson, or you can add one now."}</p>
                <Link href="/progress" className="mt-3 inline-block text-sm font-bold text-[#A07C34]">{zh ? "新增孩子 →" : "Add a child →"}</Link>
              </section>
            ) : (
              data.kids.map((k) => <KidCard key={k.id} kid={k} zh={zh} fmtDay={fmtDay} fmtTime={fmtTime} homework={homework[k.id] ?? []} words={words[k.id]} coupon={data.family.xp_coupon} />)
            )}

            {tracker.length > 0 && (
              <section id="tracker" className={`${card} scroll-mt-24`}>
                <h2 className="text-base font-black text-[#13223F]">{zh ? "上課進度" : "Class tracker"}</h2>
                <p className="mt-1 mb-4 text-xs text-gray-500">{zh ? "每上完一堂，這裡會顯示套票還剩幾堂。" : "After every class, see how many are left in the package."}</p>
                <PackageTracker packages={tracker} zh={zh} />
              </section>
            )}

            {referral?.url && (
              <ReferralShare url={referral.url} rewards={referral.rewards_available} families={referral.families_joined} />
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Tile({ icon, label, value, hint, href }: { icon: React.ReactNode; label: string; value: number; hint: string; href?: string }) {
  const body = (
    <>
      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B6478]"><span className="text-[#A07C34]">{icon}</span>{label}</p>
      <p className="mt-1.5 text-3xl font-black text-[#13223F] leading-none">{value.toLocaleString()}</p>
      <p className="mt-1.5 text-[11px] text-gray-500">{hint}</p>
    </>
  );
  const cls = "rounded-2xl bg-white border border-[#E2DDD2] p-4 shadow-sm";
  if (!href) return <div className={cls}>{body}</div>;
  return href.startsWith("#")
    ? <a href={href} className={`${cls} hover:border-[#C49A4A] transition-colors`}>{body}</a>
    : <Link href={href} className={`${cls} hover:border-[#C49A4A] transition-colors`}>{body}</Link>;
}

function KidCard({ kid, zh, fmtDay, fmtTime, homework, words, coupon }: { kid: Kid; zh: boolean; fmtDay: (s: string) => string; fmtTime: (s: string) => string; homework: Homework[]; words?: LingoCounts; coupon?: { step: number; percent: number } }) {
  const sources = [
    { key: "lesson", label: zh ? "上課" : "Lessons", xp: kid.xp_by_source.lesson },
    { key: "chess", label: zh ? "線上下棋" : "Chess site", xp: kid.xp_by_source.chess },
    { key: "arena", label: "Arena", xp: kid.xp_by_source.arena },
    { key: "homework", label: zh ? "作業" : "Homework", xp: kid.xp_by_source.homework ?? 0 },
    { key: "lingo", label: zh ? "英文單字" : "English words", xp: kid.xp_by_source.lingo ?? 0 },
    { key: "bonus", label: zh ? "教練加分" : "Coach bonus", xp: kid.xp_by_source.bonus },
  ].filter((s) => s.xp > 0);
  const games = kid.chess ? kid.chess.wins + kid.chess.losses + kid.chess.draws : 0;

  return (
    <section className={card} aria-labelledby={`kid-${kid.id}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`kid-${kid.id}`} className="font-serif-tc text-2xl font-black text-[#13223F]">
          {kid.first_name} <span className="font-sans text-sm font-semibold text-gray-500">· {kid.age}{zh ? " 歲" : ""}</span>
        </h2>
        {kid.next_lesson ? (
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#13223F]">
            <CalendarClock size={14} className="text-[#A07C34]" />
            {zh ? "下一堂：" : "Next lesson: "}{fmtDay(kid.next_lesson.start)} · {fmtTime(kid.next_lesson.start)}
            {kid.next_lesson.coach && <> · {zh ? `教練 ${kid.next_lesson.coach}` : `Coach ${kid.next_lesson.coach}`}</>}
          </p>
        ) : (
          <Link href="/book" className="text-xs font-bold text-[#A07C34]">{zh ? "預約下一堂 →" : "Book the next lesson →"}</Link>
        )}
      </header>

      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label={zh ? "本月金幣" : "Coins this month"} value={kid.xp_month.toLocaleString()} />
        <Stat label={zh ? "累積金幣" : "Total coins"} value={kid.xp_total.toLocaleString()} />
        <Stat label={zh ? "上過的課" : "Lessons taken"} value={String(kid.lessons_attended)} sub={kid.last_lesson ? (zh ? `最近：${fmtDay(kid.last_lesson.start)}` : `Last: ${fmtDay(kid.last_lesson.start)}`) : undefined} />
        <Stat label={zh ? "棋力分數" : "Chess rating"} value={kid.chess ? String(kid.chess.elo) : "—"}
          sub={kid.chess ? (games ? (zh ? `${kid.chess.wins} 勝 ${kid.chess.losses} 敗 ${kid.chess.draws} 和` : `${kid.chess.wins}W ${kid.chess.losses}L ${kid.chess.draws}D`) : (zh ? "還沒下過棋" : "No games yet")) : (zh ? "開始兒童模式後顯示" : "Shown after Kid Mode play")} />
      </dl>

      <EnglishWords kidId={kid.id} name={kid.first_name} words={words} zh={zh} />

      {coupon && coupon.step > 0 && <CouponProgress name={kid.first_name} total={kid.xp_total} step={coupon.step} percent={coupon.percent} zh={zh} />}

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="text-xs font-bold text-[#5B6478]">{zh ? "最近 8 週的金幣" : "Coins over the last 8 weeks"}</h3>
          <WeekBars weeks={kid.xp_weeks} zh={zh} />
          {sources.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-600">
              {sources.map((s) => <span key={s.key}><b className="text-[#13223F]">{s.xp.toLocaleString()}</b> {s.label}</span>)}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B6478]"><Trophy size={13} className="text-[#A07C34]" />{zh ? "練習過的主題" : "Skills worked on"}</h3>
            {kid.skills.length ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {kid.skills.map((s) => (
                  <li key={s.tag} className="rounded-full bg-[#F6F4EF] border border-[#E2DDD2] px-2.5 py-1 text-xs font-semibold text-[#13223F]">
                    {s.tag} <span className="text-gray-500 font-normal">× {s.count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-gray-500">{zh ? "教練寫下課後紀錄後，主題會出現在這裡。" : "Topics appear here once a coach writes a lesson report."}</p>
            )}
          </div>

          {homework.length > 0 && (
            <div className="rounded-2xl border border-[#E7C98A] bg-[#FBF5E8] p-4">
              <h3 className="text-xs font-bold text-[#A07C34]">
                📝 {zh ? `作業（${homework.length}）` : `Homework (${homework.length})`}
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {homework.map((h) => {
                  const late = h.due_date && h.due_date < new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
                  return (
                    <li key={h.id} className="text-sm text-[#13223F]">
                      <span className="font-semibold">{h.title}</span>
                      {h.due_date && (
                        <span className={`ml-2 text-xs ${late ? "font-semibold text-red-600" : "text-[#5B6478]"}`}>
                          {zh ? "截止 " : "due "}{fmtDay(h.due_date + "T12:00:00+08:00")}{late ? (zh ? "（已過期）" : " (overdue)") : ""}
                        </span>
                      )}
                      {h.details && <p className="mt-0.5 whitespace-pre-line text-xs text-[#5B6478]">{h.details}</p>}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[11px] text-[#5B6478]">
                {GEMS_ENABLED
                  ? (zh ? "教練會在下次上課時確認完成，孩子和你都會得到獎勵。" : "The coach ticks it done at the next lesson. Your child gets coins and you get gems.")
                  : (zh ? "教練會在下次上課時確認完成，孩子會得到金幣。" : "The coach ticks it done at the next lesson, and your child gets coins.")}
              </p>
            </div>
          )}

          {kid.latest_note && (
            <div className="rounded-2xl bg-[#F6F4EF] p-4">
              <h3 className="text-xs font-bold text-[#5B6478]">
                {zh ? "教練最近的紀錄" : "Latest coach note"} · {fmtDay(kid.latest_note.start)}{kid.latest_note.coach && <> · {kid.latest_note.coach}</>}
              </h3>
              <p className="mt-1.5 text-sm text-[#13223F] leading-relaxed">{kid.latest_note.text}</p>
              <Link href={routes.report(kid.latest_note.booking_id)} className="mt-2 inline-block text-xs font-bold text-[#A07C34]">{zh ? "看完整課後報告 →" : "Open the full report →"}</Link>
            </div>
          )}

          {kid.chess && (
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A07C34]">
              <Swords size={13} /> {zh ? `最高分 ${kid.chess.best_elo}` : `Best rating ${kid.chess.best_elo}`}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function EnglishWords({ kidId, name, words, zh }: { kidId: number; name: string; words?: LingoCounts; zh: boolean }) {
  const w = words ?? { total: 0, learning: 0, remembered: 0, used: 0, due: 0 };
  return (
    <div className="mt-4 rounded-2xl border border-[#E7C98A] bg-[#FBF5E8] p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-xs font-bold text-[#5B6478]">{zh ? "英文單字" : "English words"}</h3>
        {w.total ? (
          <p className="mt-1 text-sm text-[#13223F]">
            <b>{w.total}</b> {zh ? "個單字" : "words"} · <b>{w.remembered + w.used}</b> {zh ? "已記住" : "remembered"} · <b>{w.used}</b> {zh ? "已用在生活中" : "used for real"}
          </p>
        ) : (
          <p className="mt-1 text-sm text-gray-600">
            {zh ? `老師每堂課後會加入新學到的英文單字，${name} 可以在家練習。` : `After each lesson the teacher adds the new English words, and ${name} practises them at home.`}
          </p>
        )}
      </div>
      <Link href={`/words?kid=${kidId}`}
        className="rounded-xl bg-[#13223F] px-4 py-2 text-xs font-bold text-white">
        {w.due ? (zh ? `練習 ${w.due} 個單字 →` : `Practise ${w.due} word${w.due === 1 ? "" : "s"} →`) : (zh ? "打開單字庫 →" : "Open word bank →")}
      </Link>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-[#F6F4EF] px-4 py-3">
      <dt className="text-[11px] font-bold text-[#5B6478]">{label}</dt>
      <dd className="mt-1 text-2xl font-black text-[#13223F] leading-none">{value}</dd>
      {sub && <dd className="mt-1 text-[11px] text-gray-500">{sub}</dd>}
    </div>
  );
}

// Eight bars, one per week (Monday start, Taipei). The value sits on each bar,
// so the chart reads without hovering; a text summary is provided for screen readers.
/** Progress toward the next XP milestone, which gives the family a store coupon. */
function CouponProgress({ name, total, step, percent, zh }: { name: string; total: number; step: number; percent: number; zh: boolean }) {
  const into = total % step;
  const next = total - into + step;
  const left = next - total;
  const pct = Math.round((into / step) * 100);
  return (
    <div className="mt-4 rounded-2xl bg-[#FBF5E8] border border-[#E7C98A] px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-bold text-[#13223F]">
          {zh ? `再 ${left.toLocaleString()} 金幣，就送 ${percent}% 商店折扣券` : `${left.toLocaleString()} coins to a ${percent}% off store coupon`}
        </p>
        <p className="text-xs text-[#5B6478]">{total.toLocaleString()} / {next.toLocaleString()} {zh ? "金幣" : "coins"}</p>
      </div>
      <div className="mt-2 h-2 rounded-full bg-white overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={step} aria-valuenow={into}
        aria-label={zh ? `${name} 距離下一張折扣券的進度` : `${name}'s progress to the next coupon`}>
        <div className="h-full rounded-full bg-[#C49A4A]" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] text-[#5B6478]">
        {zh ? `每累積 ${step.toLocaleString()} 金幣，就會收到一張可在 Artecks 商店使用的折扣券（LINE 通知）。` : `Every ${step.toLocaleString()} coins, you get a coupon for the Artecks Store (sent on LINE).`}
      </p>
    </div>
  );
}

function WeekBars({ weeks, zh }: { weeks: { week_start: string; xp: number }[]; zh: boolean }) {
  const max = Math.max(1, ...weeks.map((w) => w.xp));
  const label = (iso: string) => {
    const [, m, d] = iso.split("-").map(Number);
    return `${m}/${d}`;
  };
  const total = weeks.reduce((n, w) => n + w.xp, 0);
  return (
    <figure className="mt-2">
      <div className="flex h-32 items-end gap-1.5" role="img"
        aria-label={zh ? `最近 8 週共 ${total} 金幣：${weeks.map((w) => `${label(w.week_start)} 週 ${w.xp}`).join("、")}` : `${total} coins over the last 8 weeks: ${weeks.map((w) => `week of ${label(w.week_start)} ${w.xp}`).join(", ")}`}>
        {weeks.map((w, i) => (
          <div key={w.week_start} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] font-bold text-[#13223F]">{w.xp > 0 ? w.xp : ""}</span>
            <div className={`w-full rounded-t-md ${i === weeks.length - 1 ? "bg-[#C49A4A]" : "bg-[#1C3157]"} ${w.xp === 0 ? "opacity-20" : ""}`}
              style={{ height: `${w.xp === 0 ? 3 : Math.max(6, Math.round((w.xp / max) * 78))}%` }} />
          </div>
        ))}
      </div>
      <figcaption className="mt-1 flex gap-1.5 text-[10px] text-gray-500">
        {weeks.map((w, i) => <span key={w.week_start} className={`flex-1 text-center ${i === weeks.length - 1 ? "font-bold text-[#A07C34]" : ""}`}>{i === weeks.length - 1 ? (zh ? "本週" : "This wk") : label(w.week_start)}</span>)}
      </figcaption>
    </figure>
  );
}
