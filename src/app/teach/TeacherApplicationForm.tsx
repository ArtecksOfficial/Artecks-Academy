"use client";
// "Teach with us" application form (Dec 2026) → /api/teacher-applications → Django TeacherApplication.
// The owner gets a LINE + email; the applicant sees a thank-you (no email to them for now).

import { FormEvent, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

const field = "mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal text-gray-900 focus:outline-none focus:border-[#C49A4A]";
const label = "text-xs font-semibold text-gray-600";

const SUBJECTS = [
  { v: "chess", en: "Chess", zh: "西洋棋" },
  { v: "math_in_english", en: "Math in English", zh: "英文數學" },
  { v: "english", en: "English", zh: "英文" },
  { v: "ai_for_kids", en: "AI for kids", zh: "AI 兒童課程" },
  { v: "other", en: "Other", zh: "其他" },
] as const;

const WORK_RIGHTS = [
  { v: "taiwanese", en: "Taiwanese citizen", zh: "中華民國國籍" },
  { v: "aprc", en: "APRC (permanent residency)", zh: "永久居留（APRC）" },
  { v: "spouse_visa", en: "Spouse visa (JFRV)", zh: "依親居留（配偶）" },
  { v: "gold_card", en: "Gold Card", zh: "就業金卡" },
  { v: "other", en: "Other", zh: "其他" },
  { v: "not_sure", en: "Not sure", zh: "不確定" },
] as const;

const INTRO_MAX = 1500;

export default function TeacherApplicationForm() {
  const zh = useLanguage().locale === "zh";
  const [subjects, setSubjects] = useState<string[]>([]);
  const [intro, setIntro] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  function toggle(v: string) {
    setSubjects((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!subjects.length) return setErr(zh ? "請至少選擇一個科目。" : "Choose at least one subject.");
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) || "").trim();
    setBusy(true); setErr("");
    const r = await fetch("/api/teacher-applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: s("name"), email: s("email"), line_id: s("line_id"), phone: s("phone"),
        subjects, other_subject: subjects.includes("other") ? s("other_subject") : "",
        availability: s("availability"), work_rights: s("work_rights"), intro: intro.trim(), link: s("link"),
        website: String(f.get("website") || ""),
      }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) return setSent(true);
    if (r?.status === 429) return setErr(zh ? "送出太多次了，請稍後再試，或用 LINE 聯絡我們。" : "Too many applications from here. Please try again later, or message us on LINE.");
    const d = r ? await r.json().catch(() => ({})) : {};
    const firstErr = Object.values(d as Record<string, unknown>).flat().find((x) => typeof x === "string") as string | undefined;
    setErr(firstErr || (zh ? "送出失敗，請再試一次，或用 LINE 聯絡我們。" : "Couldn't send. Please try again, or message us on LINE."));
  }

  if (sent) {
    return (
      <p role="status" className="mt-5 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800">
        {zh ? "謝謝！我們會在 3 天內與你聯絡。" : "Thanks! We'll contact you within 3 days."}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
      <label className={label}>{zh ? "姓名 *" : "Name *"}
        <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={field} />
      </label>
      <label className={label}>Email *
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} />
      </label>
      <label className={label}>{zh ? "LINE ID" : "LINE ID"}
        <input name="line_id" maxLength={60} className={field} />
      </label>
      <label className={label}>{zh ? "電話" : "Phone"}
        <input name="phone" type="tel" maxLength={30} autoComplete="tel" placeholder="09xx-xxx-xxx" className={field} />
      </label>

      <fieldset className="sm:col-span-2">
        <legend className={label}>{zh ? "想教的科目 *（可複選）" : "What would you like to teach? * (choose any)"}</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {SUBJECTS.map((x) => (
            <button key={x.v} type="button" onClick={() => toggle(x.v)} aria-pressed={subjects.includes(x.v)}
              className={`rounded-xl px-4 py-2 text-sm font-bold ${subjects.includes(x.v) ? "bg-[#13223F] text-white" : "bg-gray-100 text-gray-700"}`}>
              {zh ? x.zh : x.en}
            </button>
          ))}
        </div>
        {subjects.includes("other") && (
          <input name="other_subject" required maxLength={200} aria-label={zh ? "其他科目" : "Other subject"}
            placeholder={zh ? "例如：自然科學、程式、美術" : "e.g. science, coding, art"} className={field} />
        )}
      </fieldset>

      <label className={`${label} sm:col-span-2`}>{zh ? "可上課時間" : "When can you teach?"}
        <textarea name="availability" rows={2} maxLength={1000}
          placeholder={zh ? "例如：週二、週四下午 4 點後；週六上午" : "e.g. Tue/Thu after 4pm, Saturday mornings"} className={field} />
      </label>

      <label className={`${label} sm:col-span-2`}>{zh ? "在台灣的工作資格 *" : "Your right to work in Taiwan *"}
        <select name="work_rights" required defaultValue="" className={field}>
          <option value="" disabled>{zh ? "請選擇" : "Choose one"}</option>
          {WORK_RIGHTS.map((x) => <option key={x.v} value={x.v}>{zh ? x.zh : x.en}</option>)}
        </select>
      </label>

      <label className={`${label} sm:col-span-2`}>{zh ? "自我介紹 *" : "Tell us about yourself *"}
        <textarea name="intro" required rows={5} minLength={20} maxLength={INTRO_MAX} value={intro} onChange={(e) => setIntro(e.target.value)}
          placeholder={zh ? "你的背景、教學或帶孩子的經驗、為什麼想教⋯" : "Your background, any teaching or kids experience, why you'd like to teach…"} className={field} />
        <span className="mt-1 block text-right text-[11px] font-normal text-gray-400">{intro.length}/{INTRO_MAX}</span>
      </label>

      <label className={`${label} sm:col-span-2`}>{zh ? "相關連結（LinkedIn、個人網站等，選填）" : "A link (LinkedIn, website…, optional)"}
        <input name="link" type="url" maxLength={300} placeholder="https://" className={field} />
      </label>

      {/* Hidden from people; bots that fill it are ignored. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#C49A4A] px-6 py-3 text-sm font-black text-[#0E1E3A] disabled:opacity-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {zh ? "送出申請" : "Send application"}
        </button>
        {err && <p role="alert" className="text-sm font-semibold text-red-600">{err}</p>}
      </div>
    </form>
  );
}
