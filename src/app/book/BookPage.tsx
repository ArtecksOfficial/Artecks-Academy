"use client";
// ─── Slot booking — area → 60-min slot → details → pay / pending ─────────────
// Parents pick a coach and see that coach's own calendar (Nov 2026).
// New families' bookings still wait for the owner to confirm the place.

import SiteHeader from "@/app/components/SiteHeader";
import AuthButton from "@/app/components/AuthButton";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle, Clock, Gem, Loader2, MapPin } from "lucide-react";
import { LanguageToggle, useLanguage } from "@/lib/i18n/LanguageContext";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import { ReferralWelcome } from "@/app/components/Referral";
import { captureRef, myReferral, type MyReferral } from "@/lib/referral";
import { IS_NATIVE_BUILD, webUrl } from "@/lib/platform";
import { PACKAGES_ENABLED } from "@/lib/features";
import { loadPack, type PackContact } from "@/lib/starter-pack";
import { packPlace } from "@/lib/pack-link";
import { timesByDay, tpeDayKey, type TakenTime } from "@/lib/lesson-times";
import LineLoginButton from "@/app/components/LineLoginButton";

interface SlotResp {
  price_twd: number;
  slot_minutes: number;
  max_gems?: number;
  gem_value_twd?: number;
  coaches: { id: number; name: string; title: string; price_twd?: number }[];
  slots: { start: string; end: string; price_twd?: number }[];
  // On another subject's times: when this coach is teaching chess.
  taken_for_chess?: TakenTime[];
  // First chess lesson of a first-time family is a trial; first_time is null for guests.
  trial_price_twd?: number | null;
  first_time?: boolean | null;
  // Launch price for a new subject's first families (AI for kids, Dec 2026); null when full or none.
  founding?: { price_twd: number; spots_left: number; spots_total: number; days: number } | null;
}

// Pair and group lessons are matched by age and level, so they go through a request.
const LESSON_TYPES = [
  { key: "private", en: "1-on-1", zh: "一對一", price: 1200, href: null },
  { key: "pair", en: "Pair (2 kids)", zh: "一對二", price: 1000, href: "/request?type=pair" },
  { key: "group", en: "Small group (3+)", zh: "小班（3 人以上）", price: 800, href: "/request?type=group" },
] as const;

type ContactMethod = "line" | "whatsapp" | "sms" | "email";

const CONTACTS: { value: ContactMethod; key: DictionaryKey; placeholder: DictionaryKey }[] = [
  { value: "line", key: "line", placeholder: "contactPlaceholderLine" },
  { value: "whatsapp", key: "whatsapp", placeholder: "contactPlaceholderWhatsapp" },
  { value: "sms", key: "smsSms", placeholder: "contactPlaceholderSms" },
  { value: "email", key: "emailContact", placeholder: "contactPlaceholderEmail" },
];
const LEVELS: { value: string; key: DictionaryKey }[] = [
  { value: "beginner", key: "chessExpBeginner" },
  { value: "knows_rules", key: "chessExpKnowsRules" },
  { value: "experienced", key: "chessExpExperienced" },
];

const input =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#C49A4A] focus:ring-2 focus:ring-[#E7C98A]";
const label = "block text-xs font-semibold text-gray-600 mb-1.5";

function fmtDay(key: string, locale: string) {
  const d = new Date(`${key}T12:00:00+08:00`);
  return d.toLocaleDateString(locale === "en" ? "en-US" : "zh-TW", {
    timeZone: "Asia/Taipei", weekday: "short", month: "numeric", day: "numeric",
  });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Taipei", hour: "2-digit", minute: "2-digit" });
}
function fmtFull(iso: string, locale: string) {
  return new Date(iso).toLocaleString(locale === "en" ? "en-US" : "zh-TW", {
    timeZone: "Asia/Taipei", weekday: "short", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

/** Log in to go on with the AI Starter Pack, then come back to `next`. */
function PackLogin({ title, text, next, zh, user }: { title: string; text: string; next: string; zh: boolean; user: boolean }) {
  return (
    <section className="rounded-3xl bg-white border border-[#E7C98A] p-5 sm:p-6 shadow-sm">
      <h2 className="text-lg font-black text-[#13223F]">{title}</h2>
      <p className="mt-1.5 mb-4 text-sm text-gray-700">{text}</p>
      <LineLoginButton large next={next} label={zh ? "使用 LINE 登入" : "Continue with LINE"} />
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="mt-4 block text-center text-sm font-bold text-[#A07C34]">
        {user ? (zh ? "用其他方式登入" : "Log in another way") : (zh ? "用 Email 或 Google 登入" : "Log in with email or Google")}
      </Link>
    </section>
  );
}

export default function BookPage() {
  const { t, locale } = useLanguage();
  const zh = locale === "zh";
  const router = useRouter();
  const [subjects, setSubjects] = useState<{ key: string; en: string; zh: string; price_twd: number }[]>([]);
  const [subject, setSubject] = useState("chess");
  const [areas, setAreas] = useState<string[] | null>(null);
  const [area, setArea] = useState<string>("");
  const [resp, setData] = useState<SlotResp | null>(null);
  // Parents pick the coach; each coach's calendar is shown on its own.
  const [coachList, setCoachList] = useState<SlotResp["coaches"]>([]);
  const [coach, setCoach] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [day, setDay] = useState<string>("");
  const [slot, setSlot] = useState<string>("");
  // Each time has its own price: 1-on-1 goes up for lessons from Jan 1 2027. `data` carries the
  // price of the picked time, or of the open day before one is picked.
  const data = useMemo(() => {
    const at = resp?.slots?.find((s) => s.start === slot) ?? resp?.slots?.find((s) => tpeDayKey(s.start) === day);
    return resp && at?.price_twd != null ? { ...resp, price_twd: at.price_twd } : resp;
  }, [resp, slot, day]);
  const [contactMethod, setContactMethod] = useState<ContactMethod>("line");
  const [level, setLevel] = useState("beginner");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ start: string } | null>(null);
  const [ref, setRef] = useState("");
  const { user, isLoading } = useAuth();
  // /book?subject=ai_for_kids&pack=57: this lesson is that child's AI Starter Pack (once the workbook is ready).
  // The LINE message adds &code=…, which shows the pack before the parent logs in (`mine` is false until
  // their own account is signed in). They log in after picking a time, and only then can they book it.
  const [packWanted, setPackWanted] = useState<{ id: number; code: string } | null>(null);
  const [pack, setPack] = useState<{ id: number; name: string; age: number; price: number; mine: boolean } | null>(null);
  const [packError, setPackError] = useState<"" | "login" | "booked" | "unavailable">("");
  // The pack form only asks for name and phone, filled in from the parent's last booking. We reach them on
  // the LINE they came from, so no contact question.
  const [me, setMe] = useState<PackContact | null>(null);
  const [credits, setCredits] = useState(0);
  const [useCredit, setUseCredit] = useState(true);
  const [gems, setGems] = useState(0);
  const [useGems, setUseGems] = useState(true);

  useEffect(() => {
    if (!user) { setCredits(0); setGems(0); return; }
    fetch("/api/packages/mine", { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { setCredits(d?.credits?.private ?? 0); setGems(d?.gems ?? 0); })
      .catch(() => {});
  }, [user]);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = Number(q.get("pack"));
    if (!id) return;
    const code = q.get("code") ?? "";
    setPackWanted({ id, code });
    if (isLoading) return;
    let alive = true;
    loadPack(code).then((p) => {
      if (!alive) return;
      const kid = p?.kids.find((k) => k.id === id);
      const shared = p?.shared?.id === id ? p.shared : null;
      const found = kid ?? shared;
      const ready = found?.status === "ready";
      setMe(p?.me ?? null);
      setPack(ready ? { id, name: found.name, age: kid?.age ?? 0, price: found.price_twd, mine: !!kid } : null);
      setPackError(ready ? "" : found?.status === "used" ? "booked" : user ? "unavailable" : "login");
    });
    return () => { alive = false; };
  }, [user, isLoading]);
  // Lesson packages are chess packages for now.
  const payWithCredit = subject === "chess" && credits > 0 && useCredit;
  // Family gems take up to the server's cap off a single lesson (the server re-checks).
  const gemsAvailable = Math.min(gems, data?.max_gems ?? 0);
  const gemsToUse = !pack && !payWithCredit && useGems ? gemsAvailable : 0;
  const gemDiscount = gemsToUse * (data?.gem_value_twd ?? 3);

  // Referral discount (the server decides; this only previews it for signed-in parents):
  // a new family through an invite link, or a sharing family with a reward waiting.
  const [mineRef, setMineRef] = useState<MyReferral | null>(null);
  useEffect(() => {
    if (!user) { setMineRef(null); return; }
    myReferral(authHeaders(), ref).then(setMineRef);
  }, [user, ref]);
  const refKind = mineRef?.welcome_available ? "welcome" : (mineRef?.rewards_available ?? 0) > 0 ? "reward" : "";
  // Invited new family: NT$200 off (Dec 7 2026, no longer half price). Own reward credit: half a lesson.
  // Founding families: the server books the first families of a new subject at the launch price.
  const founding = packWanted ? null : data?.founding ?? null;
  const basePrice = pack ? pack.price : founding ? Math.min(founding.price_twd, data?.price_twd ?? 0) : (data?.price_twd ?? 0);
  const lessonPrice = basePrice;
  const refDiscount = pack || payWithCredit || !refKind ? 0
    : refKind === "welcome" ? Math.min(mineRef?.welcome_twd ?? 200, lessonPrice)
    : Math.floor(lessonPrice / 2);
  // Trial: shown unless we know this family isn't new, or a referral/package already applies.
  const trialPrice = data?.trial_price_twd ?? null;
  const showTrial = !packWanted && !!trialPrice && data?.first_time !== false && !payWithCredit && !refDiscount && !ref;
  const trialDiscount = showTrial ? Math.max(0, (data?.price_twd ?? 0) - (trialPrice ?? 0)) : 0;
  const priceToPay = Math.max(0, basePrice - gemDiscount - refDiscount - trialDiscount);
  const coachName = coachList.find((c) => c.id === coach)?.name.split(" ")[0] ?? "";
  const subjectLabel = subjects.find((x) => x.key === subject) ?? { en: "Chess", zh: "西洋棋" };

  useEffect(() => {
    // Referral links look like /book?ref=ABC1234; the code is kept for 30 days.
    setRef(captureRef());
  }, []);

  useEffect(() => {
    // /book?subject=english opens straight on English
    const want = new URLSearchParams(window.location.search).get("subject") ?? "";
    fetch("/api/slots?subjects=1").then((r) => r.json()).then((list) => {
      if (!Array.isArray(list)) return;
      setSubjects(list);
      if (list.some((x: { key: string }) => x.key === want)) setSubject(want);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setAreas(null); setArea(""); setData(null); setSlot("");
    fetch(`/api/slots?subject=${subject}`).then((r) => r.json()).then((a: string[]) => {
      setAreas(Array.isArray(a) ? a : []);
      // /book?area=Linkou (from a coach's page) opens on that area.
      const wantArea = (new URLSearchParams(window.location.search).get("area") ?? "").toLowerCase();
      const match = Array.isArray(a) ? a.find((x) => x.toLowerCase() === wantArea) : undefined;
      if (match) setArea(match);
      else if (Array.isArray(a) && a.length === 1) setArea(a[0]);
    }).catch(() => setAreas([]));
  }, [subject]);

  useEffect(() => {
    // Which coaches teach here: one call without a coach filter.
    setCoachList([]); setCoach(null); setData(null);
    if (!area) return;
    const p = new URLSearchParams({ area, days: "14", subject });
    fetch(`/api/slots?${p.toString()}`, { headers: authHeaders() }).then((r) => r.json()).then((d: SlotResp) => {
      const list = d?.coaches ?? [];
      setCoachList(list);
      // /book?coach=4 (from a coach's page) picks that coach when they teach here.
      const want = Number(new URLSearchParams(window.location.search).get("coach"));
      if (want && list.some((c) => c.id === want)) setCoach(want);
      else if (list.length === 1) setCoach(list[0].id);
    }).catch(() => setCoachList([]));
  }, [area, subject, user]);

  useEffect(() => {
    if (!area || coach == null) return;
    setLoading(true);
    setSlot("");
    const p = new URLSearchParams({ area, days: "14", subject, coach: String(coach) });
    fetch(`/api/slots?${p.toString()}`, { headers: authHeaders() }).then((r) => r.json()).then((d: SlotResp) => {
      setData(d);
      // /book?start=<iso> (a time tapped on a coach's page) picks that time.
      const wantStart = new URLSearchParams(window.location.search).get("start");
      const picked = wantStart ? d.slots?.find((s) => new Date(s.start).getTime() === new Date(wantStart).getTime()) : undefined;
      const first = picked ?? d.slots?.[0];
      const firstDay = first ?? d.taken_for_chess?.[0];
      setDay(firstDay ? tpeDayKey(firstDay.start) : "");
      if (picked) setSlot(picked.start);
    }).catch(() => setData(null)).finally(() => setLoading(false));
  }, [area, subject, user, coach]);

  // Back from logging in with a time already picked: go straight to the details.
  const details = useRef<HTMLFormElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    if (scrolled.current || !pack?.mine || !slot || !details.current) return;
    scrolled.current = true;
    if (new URLSearchParams(window.location.search).get("start")) details.current.scrollIntoView({ behavior: "smooth" });
  }, [pack, slot]);
  // The pack's own page is only about the pack: nothing else to book until we know it can't be used.
  const packOnly = !!packWanted && !pack && packError !== "unavailable";
  const packBack = packWanted ? packPlace({ pack: packWanted.id, code: packWanted.code, area, coach, start: slot }) : "/book";

  const byDay = useMemo(() => timesByDay(data?.slots ?? [], data?.taken_for_chess ?? []), [data]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    setSending(true);
    try {
      const res = await fetch("/api/slots/book", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          use_package: payWithCredit,
          coach,
          gems: gemsToUse,
          subject,
          ...(pack ? { starter_pack_student: pack.id } : {}),
          start: slot,
          area,
          parent_name: String(f.get("parent_name") || "").trim(),
          parent_phone: String(f.get("parent_phone") || "").trim(),
          ...(pack ? {} : { contact_method: contactMethod, contact_value: String(f.get("contact_value") || "").trim() }),
          student_name: pack ? pack.name : String(f.get("student_name") || "").trim(),
          student_age: pack ? pack.age : Number(f.get("student_age") || 0),
          chess_experience_level: level,
          special_notes: String(f.get("notes") || "").trim(),
          account_consent: f.get("account_consent") === "on",
          ref,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setError(t("bookTaken"));
        setSlot("");
        setData((d) => (d ? { ...d, slots: d.slots.filter((s) => s.start !== slot) } : d));
        return;
      }
      if (body.detail === "starter_pack_unavailable") { setPack(null); setPackError("unavailable"); setSlot(""); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      if (!res.ok) throw new Error(String(res.status));
      if (body.status === "confirmed" && body.pay_url) {
        try {
          const u = new URL(body.pay_url);
          // iOS app: payment runs on the web site (opens in Safari).
          if (IS_NATIVE_BUILD) window.location.href = webUrl(u.pathname + u.search);
          else router.push(u.pathname + u.search);
        } catch {
          window.location.href = IS_NATIVE_BUILD ? webUrl(body.pay_url) : body.pay_url;
        }
        return;
      }
      setPending({ start: body.start ?? slot });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError(t("reqError"));
    } finally {
      setSending(false);
    }
  }

  const contact = CONTACTS.find((c) => c.value === contactMethod)!;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />

      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        {!mineRef || mineRef.welcome_available ? <ReferralWelcome code={ref} /> : null}
        {pending ? (
          <div className="rounded-3xl bg-white border border-gray-200 p-8 text-center shadow-sm">
            <CheckCircle size={44} className="mx-auto text-emerald-500 mb-3" />
            <h1 className="text-xl font-black text-gray-900">{t("bookPendingTitle")}</h1>
            <p className="text-sm font-semibold text-[#A07C34] mt-2">{fmtFull(pending.start, locale)} · {area}</p>
            <p className="text-sm text-gray-600 mt-3 leading-relaxed">{t("bookPendingBody")}</p>
            <Link href="/" className="inline-block mt-6 text-sm font-bold text-[#A07C34]">← {t("reqBackHome")}</Link>
          </div>
        ) : (
          <>
            <div>
              <h1 className="font-serif-tc text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">{packWanted && packError !== "unavailable" ? (zh ? "預約第一堂 AI 課" : "Book the first AI lesson") : t("bookTitle")}</h1>
              {(!packWanted || packError === "unavailable") && <p className="text-sm sm:text-base text-gray-600 mt-3 leading-relaxed">{t("bookSub")}</p>}
              {!packWanted && subjects.length <= 1 && (
                <span className="inline-flex items-center gap-1.5 mt-3 rounded-full bg-white border border-gray-200 px-3 py-1 text-xs font-bold text-[#13223F]">
                  ♟ {zh ? subjectLabel.zh : subjectLabel.en} · {zh ? "全英語授課" : "taught in English"}
                </span>
              )}
            </div>

            {showTrial && (
              <div className="rounded-3xl bg-[#13223F] text-white px-5 py-4 shadow-sm">
                <p className="text-sm font-black">🎁 {zh ? `第一次來？第一堂一對一是體驗課：NT$ ${trialPrice!.toLocaleString()}` : `New here? Your first 1-on-1 lesson is a trial: NT$ ${trialPrice!.toLocaleString()}`}</p>
                <p className="text-xs text-[#C9D2E3] mt-1">
                  {zh ? `原價 NT$ ${(data?.price_twd ?? 0).toLocaleString()}。選個時間就好，不用另外申請。之後的課程照原價。`
                      : `Normally NT$ ${(data?.price_twd ?? 0).toLocaleString()}. Just pick a time below, no code needed. Lessons after that are the normal price.`}
                </p>
              </div>
            )}

            {founding && (
              <div className="rounded-3xl bg-[#13223F] text-white px-5 py-4 shadow-sm">
                <p className="text-sm font-black">
                  ⭐ {zh ? `創始家庭價：每堂 NT$ ${founding.price_twd.toLocaleString()}（前 ${Math.round(founding.days / 30)} 個月）`
                         : `Founding-family price: NT$ ${founding.price_twd.toLocaleString()} per lesson for your first ${Math.round(founding.days / 30)} months`}
                </p>
                <p className="text-xs text-[#C9D2E3] mt-1">
                  {zh ? `原價 NT$ ${(data?.price_twd ?? 0).toLocaleString()}。只限前 ${founding.spots_total} 個家庭，還剩 ${founding.spots_left} 個名額。預約第一堂就會保留，之後的課程到期前都是這個價格。`
                      : `Normally NT$ ${(data?.price_twd ?? 0).toLocaleString()}. Only for the first ${founding.spots_total} families: ${founding.spots_left} spot${founding.spots_left === 1 ? "" : "s"} left. Booking your first lesson keeps the price for every lesson until it ends.`}
                </p>
              </div>
            )}

            {pack && (
              <div className="rounded-3xl bg-[#FFD43B] text-[#13223F] px-5 py-4 shadow-sm">
                <p className="text-base font-black">
                  {zh ? `${pack.name} 的 AI 入門組合：NT$ ${pack.price.toLocaleString()}` : `AI Starter Pack for ${pack.name}: NT$ ${pack.price.toLocaleString()}`}
                </p>
                <p className="text-sm font-semibold mt-1">
                  {zh ? "第一堂 AI 課＋練習本。請在下方選擇時間，確認地點後才付款。金幣不會被扣除。" : "First AI lesson + workbook. Pick a time below. You pay after we confirm the place, and the coins aren't used up."}
                </p>
              </div>
            )}
            {packOnly && !packError && <Loader2 className="animate-spin text-gray-400 mx-auto my-8" size={24} />}
            {packError === "login" && (
              <PackLogin next={packBack} zh={zh} user={!!user}
                title={zh ? "登入以預約 AI 入門組合" : "Log in to book your AI Starter Pack"}
                text={zh ? "登入後會直接回到這一頁。" : "You'll come straight back to this page."} />
            )}
            {packError === "booked" && (
              <section className="rounded-3xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
                <h2 className="text-lg font-black text-[#13223F]">{zh ? "這堂課已經預約好了" : "This lesson is already booked"}</h2>
                <Link href={user ? "/dashboard" : "/login?next=/dashboard"} className="mt-2 inline-block text-sm font-bold text-[#A07C34]">
                  {user ? (zh ? "查看我的課程 →" : "See my lessons →") : (zh ? "登入查看上課時間 →" : "Log in to see the time →")}
                </Link>
              </section>
            )}
            {packError === "unavailable" && (
              <p role="alert" className="rounded-3xl bg-white border border-[#E7C98A] px-5 py-4 text-sm text-[#13223F]">
                {(zh ? "這位孩子目前無法使用 AI 入門組合，以下為一般課程價格。" : "This child can't use the AI Starter Pack right now, so the prices below are the normal ones.")}{" "}
                <Link href="/ai-for-kids#starter-pack" className="font-bold underline">{zh ? "查看原因" : "See why"}</Link>
              </p>
            )}

            {/* Lesson type */}
            {!pack && !packOnly && <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">{zh ? "上課方式" : "Lesson type"}</h2>
              <div className="grid sm:grid-cols-3 gap-2">
                {LESSON_TYPES.map((lt) => {
                  const body = (
                    <>
                      <span className="block text-sm font-bold">{zh ? lt.zh : lt.en}</span>
                      <span className={`block text-xs mt-0.5 ${lt.href ? "text-gray-500" : "text-[#E7C98A]"}`}>
                        {lt.href
                          ? <>NT$ {lt.price.toLocaleString()} / {zh ? "人・堂" : "student"}{zh ? " · 依年齡程度配對" : " · we match kids by age & level"}</>
                          : (zh ? "價格依教練而定，選教練時會看到" : "Each coach sets their price; you'll see it below")}
                      </span>
                    </>
                  );
                  return lt.href ? (
                    <Link key={lt.key} href={lt.href} className="rounded-2xl px-4 py-3 text-left bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                      {body}
                      <span className="block text-[11px] font-bold text-[#A07C34] mt-1">{zh ? "申請配對 →" : "Request a match →"}</span>
                    </Link>
                  ) : (
                    <div key={lt.key} aria-current="true" className="rounded-2xl px-4 py-3 text-left bg-[#13223F] text-white">
                      {body}
                      <span className="block text-[11px] font-bold text-[#E7C98A] mt-1">{zh ? "直接選下方時間" : "Pick a time below"}</span>
                    </div>
                  );
                })}
              </div>
            </section>}

            {/* Subject */}
            {!pack && !packOnly && subjects.length > 1 && (
              <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">{zh ? "想學什麼？" : "What would you like to learn?"}</h2>
                <div className="grid grid-cols-2 gap-2 sm:max-w-md">
                  {subjects.map((x) => (
                    <button key={x.key} type="button" onClick={() => setSubject(x.key)} aria-pressed={subject === x.key}
                      className={`rounded-2xl px-4 py-3 text-left transition-colors ${
                        subject === x.key ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                      <span className="block text-sm font-bold">{zh ? x.zh : x.en}</span>
                      <span className={`block text-xs mt-0.5 ${subject === x.key ? "text-[#E7C98A]" : "text-gray-500"}`}>NT$ {x.price_twd.toLocaleString()} / {zh ? "堂" : "lesson"}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Area */}
            {!packOnly && <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">{t("bookArea")}</h2>
              {areas === null && <Loader2 className="animate-spin text-gray-300" size={18} />}
              {areas?.length === 0 && (
                <p className="text-sm text-gray-600">
                  {t("bookNoAreas")} <Link href="/request" className="font-bold text-[#A07C34]">→</Link>
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {areas?.map((a) => (
                  <button key={a} type="button" onClick={() => setArea(a)} aria-pressed={area === a}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      area === a ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                    <MapPin size={13} /> {a}
                  </button>
                ))}
              </div>
              {area && (
                <p className="text-xs text-gray-500 mt-3">
                  {zh ? `確切上課地點（${area}）會在預約後透過 LINE 與您確認。` : `We'll confirm the exact place in ${area} with you on LINE after you book.`}
                </p>
              )}
            </section>}

            {/* Coach */}
            {!packOnly && area && coachList.length > 0 && (
              <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">{zh ? "選擇教練" : "Pick a coach"}</h2>
                  <Link href="/coaches" className="text-xs font-bold text-[#A07C34] hover:text-[#8A6A2C]">{zh ? "認識教練 →" : "Meet the coaches →"}</Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {coachList.map((c) => (
                    <button key={c.id} type="button" onClick={() => { setCoach(c.id); setSlot(""); }} aria-pressed={coach === c.id}
                      className={`rounded-2xl px-4 py-2.5 text-left transition-colors ${
                        coach === c.id ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                      <span className="block text-sm font-bold">{c.name}</span>
                      {c.title && <span className={`block text-[11px] ${coach === c.id ? "text-[#E7C98A]" : "text-gray-500"}`}>{c.title}</span>}
                      {!pack && c.price_twd != null && (
                        <span className={`mt-0.5 block text-xs font-bold ${coach === c.id ? "text-white" : "text-[#13223F]"}`}>
                          NT$ {c.price_twd.toLocaleString()} {zh ? "／堂" : "/ lesson"}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Time */}
            {!packOnly && area && coach != null && (
              <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">{t("bookPickTime")}</h2>
                  {data && <span className="text-xs text-gray-500">{coachName ? `${coachName} · ` : ""}NT$ {basePrice.toLocaleString()} {t("bookPerLesson")} · {data.slot_minutes} min</span>}
                </div>

                {loading && <Loader2 className="animate-spin text-gray-300 my-4" size={20} />}
                {!loading && data && data.slots.length === 0 && (
                  <p className="text-sm text-gray-500 py-2">{t("bookNoSlots")}</p>
                )}

                {!loading && byDay.size > 0 && (
                  <>
                    <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1" role="tablist">
                      {[...byDay.keys()].map((k) => (
                        <button key={k} type="button" role="tab" aria-selected={day === k} onClick={() => { setDay(k); setSlot(""); }}
                          className={`flex-shrink-0 rounded-2xl px-3.5 py-2 text-xs font-bold transition-colors ${
                            day === k ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                          {fmtDay(k, locale)}
                          <span className={`block text-[10px] font-semibold ${day === k ? "text-[#E7C98A]" : "text-gray-400"}`}>
                            {byDay.get(k)!.filter((s) => !s.taken).length || (zh ? "棋課" : "Chess")}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
                      {(byDay.get(day) ?? []).map((s) => s.taken ? (
                        <div key={`taken-${s.start}`} className="rounded-xl border border-gray-200 bg-gray-100 py-1.5 text-center text-sm font-bold text-gray-500">
                          <span className="line-through">{fmtTime(s.start)}</span>
                          <span className="block text-[11px] font-semibold">{zh ? "已排西洋棋課" : "Taken for chess"}</span>
                        </div>
                      ) : (
                        <button key={s.start} type="button" onClick={() => setSlot(s.start)} aria-pressed={slot === s.start}
                          className={`rounded-xl py-3 text-sm font-bold transition-colors border ${
                            slot === s.start ? "bg-[#13223F] text-white border-[#13223F]"
                              : "bg-white text-[#A07C34] border-[#E7C98A] hover:border-[#C49A4A]"}`}>
                          {fmtTime(s.start)}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <Link href="/request" className="block mt-3 text-xs font-semibold text-gray-500 hover:text-[#8A6A2C]">
                  {t("bookCantFind")}
                </Link>
                {PACKAGES_ENABLED && subject === "chess" && credits === 0 && (
                  <Link href="/packages" className="block mt-2 text-xs font-bold text-[#A07C34] hover:text-[#8A6A2C]">
                    {t("bookPackagesLink")}
                  </Link>
                )}
              </section>
            )}

            {/* Details */}
            {!packOnly && slot && pack && !pack.mine && (
              <PackLogin next={packBack} zh={zh} user={!!user}
                title={`${fmtFull(slot, locale)} · NT$ ${pack.price.toLocaleString()}`}
                text={user ? (zh ? "目前登入的不是領取這個組合的帳號。請用收到訊息的 LINE 登入。" : "You're logged in to a different account. Log in with the LINE that got the message.")
                  : (zh ? "登入後會直接回到這個時間，完成預約。" : "Log in to finish booking. We'll bring you back to this time.")} />
            )}
            {!packOnly && slot && (!pack || pack.mine) && (
              <form ref={details} onSubmit={submit} className="scroll-mt-20 rounded-3xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FBF5E8] px-4 py-3">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#13223F]">
                    <Clock size={15} /> {fmtFull(slot, locale)} · {area}{coachName ? ` · ${coachName}` : ""}
                  </span>
                  <button type="button" onClick={() => setSlot("")} className="text-xs font-semibold text-[#A07C34]">{t("bookChange")}</button>
                </div>

                <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">{t("bookDetails")}</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={label} htmlFor="parent_name">{t("reqParentName")} *</label>
                    <input id="parent_name" name="parent_name" required maxLength={100} className={input} autoComplete="name" defaultValue={pack ? me?.name : undefined} key={`n${me?.name ?? ""}`} />
                  </div>
                  <div>
                    <label className={label} htmlFor="parent_phone">{t("reqPhone")} *</label>
                    <input id="parent_phone" name="parent_phone" required maxLength={30} inputMode="tel" autoComplete="tel" placeholder="0912 345 678" className={input} defaultValue={pack ? me?.phone : undefined} key={`p${me?.phone ?? ""}`} />
                  </div>
                </div>
                {!pack && <>
                <div>
                  <span className={label}>{t("reqContactHow")} *</span>
                  <div className="grid grid-cols-4 gap-2">
                    {CONTACTS.map((c) => (
                      <button key={c.value} type="button" onClick={() => setContactMethod(c.value)} aria-pressed={contactMethod === c.value}
                        className={`rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                          contactMethod === c.value ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                        {t(c.key)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={label} htmlFor="contact_value">{contactMethod === "line" ? t("reqContactValue") : t("contactValue")} *</label>
                  <input id="contact_value" name="contact_value" required maxLength={200}
                    type={contactMethod === "email" ? "email" : "text"} placeholder={t(contact.placeholder)} className={input} />
                </div>
                </>}
                {!pack && <div className="grid grid-cols-[1fr_96px] gap-4">
                  <div>
                    <label className={label} htmlFor="student_name">{t("reqStudentName")} *</label>
                    <input id="student_name" name="student_name" required maxLength={100} className={input} />
                  </div>
                  <div>
                    <label className={label} htmlFor="student_age">{t("reqStudentAge")} *</label>
                    <input id="student_age" name="student_age" required type="number" min={3} max={99} className={input} />
                  </div>
                </div>}
                {subject === "chess" && <div>
                  <span className={label}>{t("reqLevel")}</span>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {LEVELS.map((l) => (
                      <button key={l.value} type="button" onClick={() => setLevel(l.value)} aria-pressed={level === l.value}
                        className={`rounded-xl px-3 py-2.5 text-xs font-semibold text-left transition-colors ${
                          level === l.value ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                        {t(l.key)}
                      </button>
                    ))}
                  </div>
                </div>}
                <div>
                  <label className={label} htmlFor="notes">{t("reqNotes")}</label>
                  <textarea id="notes" name="notes" rows={2} maxLength={2000} className={input} />
                </div>
                {/* An Artecks Chess account is only for chess lessons. */}
                {subject === "chess" && <label className="flex items-start gap-3 rounded-2xl bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-700 leading-relaxed cursor-pointer">
                  <input type="checkbox" name="account_consent" required className="mt-0.5 accent-[#13223F] w-4 h-4 flex-shrink-0" />
                  <span>{t("consentLabel")}</span>
                </label>}

                {subject === "chess" && credits > 0 && (
                  <label className="flex items-center gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 cursor-pointer">
                    <input type="checkbox" checked={useCredit} onChange={(e) => setUseCredit(e.target.checked)}
                      className="accent-emerald-600 w-4 h-4 flex-shrink-0" />
                    <span className="font-semibold">{t("bookUseCredit")}</span>
                    <span className="ml-auto text-xs">{credits} {t("bookCreditsLeft")}</span>
                  </label>
                )}

                {!pack && !payWithCredit && gemsAvailable > 0 && (
                  <label className="flex items-center gap-3 rounded-2xl bg-[#FBF5E8] border border-[#E7C98A] px-4 py-3 text-sm text-[#13223F] cursor-pointer">
                    <input type="checkbox" checked={useGems} onChange={(e) => setUseGems(e.target.checked)}
                      className="accent-[#C49A4A] w-4 h-4 flex-shrink-0" />
                    <Gem size={15} className="text-[#A07C34] flex-shrink-0" />
                    <span className="font-semibold">
                      {zh ? `使用 ${gemsAvailable} 顆寶石折抵 NT$ ${(gemsAvailable * (data?.gem_value_twd ?? 3)).toLocaleString()}`
                          : `Use ${gemsAvailable} gems for NT$ ${(gemsAvailable * (data?.gem_value_twd ?? 3)).toLocaleString()} off`}
                    </span>
                    <span className="ml-auto text-xs text-[#5B6478]">{zh ? `共 ${gems} 顆` : `${gems} gems`}</span>
                  </label>
                )}

                {refDiscount > 0 && (
                  <p className="flex items-center justify-between rounded-2xl bg-[#FBF5E8] border border-[#E7C98A] px-4 py-3 text-sm font-semibold text-[#13223F]">
                    <span>🎁 {t(refKind === "reward" ? "refDiscountReward" : "refDiscountWelcome")}</span>
                    <span>− NT$ {refDiscount.toLocaleString()}</span>
                  </p>
                )}

                {showTrial && trialDiscount > 0 && (
                  <p className="flex items-center justify-between rounded-2xl bg-[#FBF5E8] border border-[#E7C98A] px-4 py-3 text-sm font-semibold text-[#13223F]">
                    <span>🎁 {zh ? "體驗課（新家庭第一堂）" : "Trial lesson (new family's first lesson)"}</span>
                    <span>− NT$ {trialDiscount.toLocaleString()}</span>
                  </p>
                )}
                {showTrial && data?.first_time == null && (
                  <p className="text-[11px] text-gray-500 -mt-2">
                    {zh ? "已經上過課的家庭將以原價計算，下一頁會顯示實際金額。" : "Families who've had lessons before pay the normal price; the next page shows the exact amount."}
                  </p>
                )}

                {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}

                {/* Cancellation rules shown before booking (Dec 10 2026): same as /refund and the LINE auto-reply. */}
                <div className="rounded-2xl bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-600 leading-relaxed">
                  <p className="font-bold text-gray-800 mb-1">{zh ? "請假與取消" : "Cancelling a lesson"}</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    <li>{zh ? "上課前 12 小時以前請假：不收費" : "12+ hours before the lesson: free"}</li>
                    <li>{zh ? "上課前 12 小時內請假：收 50%" : "Less than 12 hours before: 50% of the price"}</li>
                    <li>{zh ? "未請假直接缺席：收全額" : "Missed without telling us: full price"}</li>
                  </ul>
                  <a href="/refund" target="_blank" rel="noopener noreferrer" className="inline-block mt-1 font-semibold text-[#A07C34]">
                    {zh ? "完整退款政策" : "Full refund policy"} →
                  </a>
                </div>

                <button type="submit" disabled={sending}
                  className="w-full rounded-2xl bg-[#13223F] hover:bg-[#1C3157] disabled:opacity-60 text-white font-black py-4 text-base transition-colors shadow-lg">
                  {sending ? t("bookSending") : payWithCredit ? t("bookSubmitCredit") : `${t("bookSubmit")} · NT$ ${priceToPay.toLocaleString()}`}
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}
