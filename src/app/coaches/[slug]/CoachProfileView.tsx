"use client";
// A teacher's own page. The first card answers a parent's questions in 10 seconds: who, how much,
// when, and Book. Then highlights, real stats, about, experience, education, languages,
// testimonials, ratings, open times (tap one to book it), classes, and a message form.
// Dec 2026: trust stats counted from real lessons, and subject chips that link to
// /coaches?subject=…. Booking stays on /book; no contact details are shown.

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Award, BadgeCheck, CalendarClock, CalendarPlus, MessageCircle, Quote, Star } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import CoachAvatar from "@/app/components/CoachAvatar";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { routes } from "@/lib/platform";
import type { CoachPageData } from "@/lib/coach-page";
import type { AcademySession } from "@/lib/types";
import MessageCoachForm from "./MessageCoachForm";
import { bioFor, levelLabel, MAX_HIGHLIGHTS, pick, yearsLabel } from "@/lib/coach-profile";
import { fromPriceLabel, nextOpenLabel, statLines, subjectChips } from "@/lib/coach-stats";

const TZ = "Asia/Taipei";
const heading = "font-serif-tc text-xl sm:text-2xl font-black text-[#13223F]";

/** Experience and education rows: what, where, years. Missing parts are left out. */
function Entries({ rows }: { rows: [string, string, string][] }) {
  return (
    <ul className="mt-3 flex flex-col gap-3">
      {rows.map(([what, where, years], i) => (
        <li key={i} className="border-l-2 border-[#E7C98A] pl-3.5">
          <p className="font-bold text-[#13223F]">{what}</p>
          {(where || years) && <p className="text-sm text-[#5B6478]">{[where, years].filter(Boolean).join(" · ")}</p>}
        </li>
      ))}
    </ul>
  );
}

function Stars({ value, label, size = 20 }: { value: number; label: string; size?: number }) {
  const row = (color: string) => [1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={`shrink-0 ${color}`} aria-hidden />);
  return (
    <span role="img" aria-label={label} className="relative inline-flex">
      {row("fill-gray-200 text-gray-200")}
      <span className="absolute inset-y-0 left-0 flex overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>{row("fill-[#C49A4A] text-[#C49A4A]")}</span>
    </span>
  );
}

export default function CoachProfileView({ data, sessions }: { data: CoachPageData; sessions: AcademySession[] }) {
  const { locale } = useLanguage();
  const zh = locale === "zh";
  const { coach, book_subject: subject, price_twd: price, open_times: openTimes } = data;
  const subjects = subjectChips(coach.subjects);
  const trust = statLines(data.stats, zh);
  const fromPrice = fromPriceLabel(data.stats?.from_price_twd ?? price, zh);
  const first = coach.name.split(" ")[0];
  const { achievements = [], experience = [], education = [], languages = [], testimonials = [] } = data.profile ?? {};
  const highlights = achievements.slice(0, MAX_HIGHLIGHTS).map((x) => pick(x.text, x.text_zh, zh));
  const bio = bioFor(coach.bio, zh);
  const ratings = data.ratings;
  const ratingCount = zh ? `${ratings?.count} 則評分` : `${ratings?.count} ratings`;
  const nextOpen = nextOpenLabel(openTimes.flatMap((a) => a.days.flatMap((d) => d.times)).sort()[0], zh);
  const [areaIdx, setAreaIdx] = useState(0);
  const area = openTimes[areaIdx];

  const fmt = useMemo(() => ({
    day: new Intl.DateTimeFormat(zh ? "zh-TW" : "en-US", { weekday: "short", month: "short", day: "numeric", timeZone: TZ }),
    time: new Intl.DateTimeFormat(zh ? "zh-TW" : "en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ }),
    full: new Intl.DateTimeFormat(zh ? "zh-TW" : "en-US", {
      weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ,
    }),
  }), [zh]);

  const bookHref = (extra: Record<string, string> = {}) =>
    `/book?${new URLSearchParams({ subject: subject ?? "", coach: String(coach.id), ...extra }).toString()}`;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />
      <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-8">
        <Link href="/coaches" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A07C34] hover:underline w-fit">
          <ArrowLeft size={15} aria-hidden /> {zh ? "所有老師" : "All coaches"}
        </Link>

        {/* Who, how much, when, book */}
        <section className="rounded-3xl border border-[#E2DDD2] bg-white p-5 sm:p-8 shadow-sm">
          <div className="flex items-start gap-4 sm:gap-6">
            <CoachAvatar coach={coach} className="h-24 w-24 sm:h-36 sm:w-36 rounded-full"
              initialsClassName="bg-[#13223F] text-3xl sm:text-4xl font-black text-[#E7C98A]" />
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-baseline gap-x-2 font-serif-tc text-2xl sm:text-4xl font-black leading-tight text-[#13223F]">
                {coach.name}{coach.name_zh && <span className="text-lg sm:text-xl font-semibold text-[#5B6478]">{coach.name_zh}</span>}
              </h1>
              {(coach.title || coach.title_zh) && <p className="mt-1 text-sm sm:text-base font-semibold text-[#A07C34]">{pick(coach.title, coach.title_zh, zh)}</p>}
              {ratings?.average != null && (
                <a href="#ratings" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#13223F] hover:underline">
                  <Star size={16} className="fill-[#C49A4A] text-[#C49A4A]" aria-hidden /> {ratings.average.toFixed(1)}
                  <span className="font-semibold text-[#5B6478]">{ratingCount}</span>
                </a>
              )}
              {subjects.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {subjects.map((x) => (
                    <Link key={x} href={`/coaches?subject=${encodeURIComponent(x)}`}
                      title={zh ? `看所有教「${x}」的老師` : `See every coach who teaches ${x}`}
                      className="rounded-full bg-[#FBF5E8] px-3 py-1 text-xs font-bold text-[#A07C34] hover:bg-[#F3E6C8]">{x}</Link>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-4 rounded-2xl bg-[#F6F4EF] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {fromPrice && (
                <p className="text-sm text-[#5B6478]">
                  <span className="text-lg font-black text-[#13223F]">{fromPrice}</span>{" "}
                  <span className="whitespace-nowrap">{zh ? "（60 分鐘）" : "(60 minutes)"}</span>
                </p>
              )}
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[#13223F]">
                <CalendarClock size={16} className="shrink-0 text-[#A07C34]" aria-hidden />
                {nextOpen ?? (zh ? "目前沒有空檔，歡迎留言詢問" : "No open times now. Message to ask")}
              </p>
            </div>
            {subject ? (
              <Link href={bookHref()} className="flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#C49A4A] px-6 py-3.5 text-sm font-black text-[#0E1E3A] hover:bg-[#D4AE63]">
                <CalendarPlus size={17} aria-hidden /> {zh ? "預約課程" : "Book a lesson"}
              </Link>
            ) : (
              <a href="#message" className="flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#13223F] px-6 py-3.5 text-sm font-black text-white hover:bg-[#1c2f55]">
                <MessageCircle size={17} aria-hidden /> {zh ? "留言詢問" : "Send a message"}
              </a>
            )}
          </div>
          {highlights.length > 0 && (
            <ul className="mt-5 flex flex-col gap-2" aria-label={zh ? "亮點" : "Highlights"}>
              {highlights.map((x) => (
                <li key={x} className="flex items-start gap-2.5 text-base font-bold text-[#13223F]">
                  <Award size={20} className="mt-0.5 shrink-0 text-[#A07C34]" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          )}
          {trust.length > 0 && (
            <ul className="mt-5 grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-2" aria-label={zh ? "在 Artecks 的教學紀錄" : "Teaching record on Artecks"}>
              {trust.map((x) => (
                <li key={x} className="flex items-center gap-2 rounded-2xl border border-[#E2DDD2] px-3 py-2.5 text-xs font-bold text-[#13223F]">
                  <BadgeCheck size={16} className="shrink-0 text-[#A07C34]" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* About, experience, education, languages: an empty one isn't shown */}
        {(bio || experience.length + education.length + languages.length > 0) && (
          <section className="flex flex-col gap-6 rounded-3xl border border-[#E2DDD2] bg-white p-5 sm:p-8 shadow-sm [&>div+div]:border-t [&>div+div]:border-gray-100 [&>div+div]:pt-6">
            {bio && (
              <div>
                <h2 className={heading}>{zh ? `關於 ${first}` : `About ${first}`}</h2>
                <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-[#3A4256]">{bio}</p>
              </div>
            )}
            {experience.length > 0 && (
              <div>
                <h2 className={heading}>{zh ? "經歷" : "Experience"}</h2>
                <Entries rows={experience.map((x) => [pick(x.role, x.role_zh, zh), pick(x.place, x.place_zh, zh), yearsLabel(x, zh)])} />
              </div>
            )}
            {education.length > 0 && (
              <div>
                <h2 className={heading}>{zh ? "學歷" : "Education"}</h2>
                <Entries rows={education.map((x) => [pick(x.subject, x.subject_zh, zh), pick(x.school, x.school_zh, zh), yearsLabel(x, zh)])} />
              </div>
            )}
            {languages.length > 0 && (
              <div>
                <h2 className={heading}>{zh ? "語言" : "Languages"}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {languages.map((x) => (
                    <li key={x.name + x.name_zh} className="rounded-full bg-[#F6F4EF] px-3.5 py-1.5 text-sm font-bold text-[#13223F]">
                      {pick(x.name, x.name_zh, zh)}
                      {x.level && <span className="font-semibold text-[#5B6478]"> · {levelLabel(x.level, zh)}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {testimonials.length > 0 && (
          <section className="rounded-3xl border border-[#E2DDD2] bg-white p-5 sm:p-8 shadow-sm">
            <h2 className={heading}>{zh ? "家長怎麼說" : "What parents say"}</h2>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {testimonials.map((x) => (
                <li key={x.quote + x.quote_zh}>
                  <figure className="flex h-full flex-col gap-3 rounded-2xl bg-[#FBF5E8] p-4">
                    <Quote size={18} className="text-[#C49A4A]" aria-hidden />
                    <blockquote className="whitespace-pre-line text-sm leading-relaxed text-[#3A4256]">{pick(x.quote, x.quote_zh, zh)}</blockquote>
                    <figcaption className="mt-auto text-xs font-bold text-[#13223F]">{pick(x.author, x.author_zh, zh)}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Real parent ratings from paid lessons, counted by Django. Under 5 there are no stars. */}
        {ratings && (
          <section id="ratings" className="rounded-3xl border border-[#E2DDD2] bg-white p-5 sm:p-8 shadow-sm">
            <h2 className={heading}>{zh ? "家長評分" : "Parent ratings"}</h2>
            {ratings.average == null ? (
              <>
                <p className="mt-3 text-base font-bold text-[#13223F]">{zh ? "Artecks 新老師" : "New on Artecks"}</p>
                <p className="mt-1 text-sm text-[#5B6478]">
                  {zh ? "有 5 則以上家長評分後，這裡會顯示星等。只有在 Artecks 付費上課的家長可以評分。"
                    : "Stars show here after 5 parent ratings. Only parents who paid for a lesson on Artecks can rate."}
                </p>
              </>
            ) : (
              <>
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-3xl font-black text-[#13223F]">{ratings.average.toFixed(1)}</span>
                  <Stars value={ratings.average} label={zh ? `${ratings.average.toFixed(1)} 顆星（滿分 5）` : `${ratings.average.toFixed(1)} out of 5 stars`} />
                  <span className="text-sm font-semibold text-[#5B6478]">{ratingCount}</span>
                </p>
                <p className="mt-1 text-sm text-[#5B6478]">{zh ? "來自在 Artecks 付費上課的家長。" : "From parents who paid for lessons on Artecks."}</p>
                {ratings.comments.length > 0 && (
                  <ul className="mt-4 flex flex-col gap-3">
                    {ratings.comments.map((x, i) => (
                      <li key={i} className="rounded-2xl bg-[#F6F4EF] p-4">
                        <Stars value={x.rating} size={14} label={zh ? `${x.rating} 顆星` : `${x.rating} stars`} />
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#3A4256]">{x.comment}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        )}

        {/* Schedule */}
        <section className="rounded-3xl border border-[#E2DDD2] bg-white p-6 sm:p-8 shadow-sm">
          <h2 className={heading}>{zh ? `${first} 的可預約時間` : `When ${first} can teach`}</h2>
          {openTimes.length === 0 ? (
            <p className="mt-3 text-sm text-[#5B6478]">
              {zh
                ? `${first} 目前沒有開放的時段。請在下方留言，我們會幫你約時間。`
                : `${first} has no open times listed right now. Send a message below and we'll find a time with you.`}
            </p>
          ) : (
            <>
              <p className="mt-1 text-sm text-[#5B6478]">
                {zh ? `接下來 ${data.open_days} 天的空檔，點選時間即可預約。` : `Open times in the next ${data.open_days} days. Tap a time to book it.`}
              </p>
              {openTimes.length > 1 && (
                <div className="mt-4 flex flex-wrap gap-2" role="tablist">
                  {openTimes.map((a, i) => (
                    <button key={a.area} type="button" role="tab" aria-selected={i === areaIdx} onClick={() => setAreaIdx(i)}
                      className={`rounded-full px-4 py-1.5 text-sm font-bold ${i === areaIdx ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-700"}`}>
                      {a.area || (zh ? "地點待定" : "Place to be agreed")}
                    </button>
                  ))}
                </div>
              )}
              {openTimes.length === 1 && area.area && (
                <p className="mt-3 text-sm font-semibold text-[#13223F]">📍 {area.area}</p>
              )}
              <ul className="mt-4 flex flex-col gap-3">
                {area.days.map((d) => (
                  <li key={d.date} className="flex flex-col sm:flex-row sm:items-start gap-2">
                    <span className="w-32 shrink-0 pt-2.5 text-sm font-bold text-[#13223F]">{fmt.day.format(new Date(d.times[0]))}</span>
                    <div className="grid flex-1 grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
                      {d.times.map((t) => (
                        <Link key={t} href={bookHref({ area: area.area, start: t })}
                          className="flex h-10 items-center justify-center whitespace-nowrap rounded-xl border border-[#E7C98A] bg-[#FBF5E8] px-2 text-sm font-bold tabular-nums text-[#13223F] hover:bg-[#C49A4A] hover:text-[#0E1E3A]">
                          {fmt.time.format(new Date(t))}
                        </Link>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {subject && (
            <Link href={bookHref()}
              className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-[#C49A4A] px-4 py-3.5 text-sm font-black text-[#0E1E3A] hover:bg-[#D4AE63]">
              <CalendarPlus size={17} aria-hidden /> {zh ? `預約 ${first} 的課` : `Book a lesson with ${first}`}
            </Link>
          )}
        </section>

        {/* Group classes */}
        {sessions.length > 0 && (
          <section>
            <h2 className="font-serif-tc text-2xl font-black text-[#13223F]">{zh ? `${first} 的近期班級課` : `Upcoming classes with ${first}`}</h2>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sessions.map((s) => (
                <li key={s.id}>
                  <Link href={routes.session(s.id)} className="block rounded-2xl border border-[#E2DDD2] bg-white p-4 hover:shadow-md transition-shadow">
                    <p className="font-bold text-[#13223F]">{s.title}</p>
                    <p className="mt-1 text-sm text-[#5B6478]">{fmt.full.format(new Date(s.start_time))}</p>
                    <p className="text-sm text-[#5B6478]">{s.location_name}{s.price_twd ? ` · NT$${s.price_twd.toLocaleString()}` : ""}</p>
                    {s.is_full && <p className="mt-1 text-xs font-bold text-red-600">{zh ? "已額滿" : "Full"}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Message */}
        <section id="message" className="rounded-3xl border border-[#E2DDD2] bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="flex items-center gap-2 font-serif-tc text-2xl font-black text-[#13223F]">
            <MessageCircle size={22} aria-hidden /> {zh ? `留言給 ${first}` : `Message ${first}`}
          </h2>
          <p className="mt-1 text-sm text-[#5B6478]">
            {zh ? `訊息會傳給 Artecks，我們會盡快透過 LINE 回覆你。預約和付款都在 Artecks 完成，請不要在訊息中留下電話、Email 或 LINE ID。`
              : `Your message goes to Artecks, and we'll reply on LINE soon. Booking and payment happen on Artecks, so please don't put phone numbers, emails or LINE IDs in your message.`}
          </p>
          <MessageCoachForm coachKey={coach.slug || String(coach.id)} firstName={first} zh={zh} />
        </section>
      </main>
    </div>
  );
}
