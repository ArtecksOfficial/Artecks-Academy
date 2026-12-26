"use client";
// Coach dashboard → Profile: highlights, experience, education, languages and testimonials for the
// coach's public page, each in English and Chinese. One language is enough; the page falls back to it.
// A testimonial shows only with the parent's permission and after Artecks approves it. Django decides both.

import { useEffect, useState } from "react";
import { ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { authHeaders } from "@/lib/auth-client";
import { CONTACT_ERROR, contactError } from "@/lib/contact-guard";

type Row = Record<string, string | number | boolean | null | undefined>;
type Section = "achievements" | "experience" | "education" | "languages" | "testimonials";
type Details = Record<Section, Row[]>;
type Bi = [en: string, zh: string];
interface Field { key: string; label: Bi; kind?: "text" | "long" | "year" | "check" | "level"; max?: number; hint?: string }

const text = (key: string, en: string, zh: string, hint: string, hintZh: string, max = 150, kind: Field["kind"] = "text"): Field[] => [
  { key, label: [`${en} (English)`, `${zh}（英文）`], hint, max, kind },
  { key: `${key}_zh`, label: [`${en} (Chinese)`, `${zh}（中文）`], hint: hintZh, max, kind },
];
const years: Field[] = [
  { key: "start_year", label: ["From (year)", "開始（年）"], kind: "year" },
  { key: "end_year", label: ["To (year)", "結束（年）"], kind: "year" },
];

const SECTIONS: { key: Section; title: Bi; help: Bi; add: Bi; needs: string[]; fields: Field[] }[] = [
  {
    key: "achievements", title: ["Achievements", "成就"], add: ["Add an achievement", "新增成就"], needs: ["text"],
    help: ["The first 3 show at the top of your page. The first one also shows on your card.", "前 3 項會顯示在你頁面的最上方，第 1 項也會顯示在你的名片上。"],
    fields: text("text", "Achievement", "成就", "e.g. City chess champion, 2022", "例如：2022 年市賽冠軍"),
  },
  {
    key: "experience", title: ["Experience", "經歷"], add: ["Add experience", "新增經歷"], needs: ["role"],
    help: ["Start with your teaching work.", "請先寫教學經歷。"],
    fields: [...text("role", "Role", "職稱", "e.g. Chess teacher", "例如：西洋棋老師"), ...text("place", "Place", "地點", "e.g. Taipei", "例如：台北"), ...years,
      { key: "is_current", label: ["I still do this", "目前仍在職"], kind: "check" }],
  },
  {
    key: "education", title: ["Education", "學歷"], add: ["Add education", "新增學歷"], needs: ["subject"],
    help: ["Degrees and courses.", "學位與課程。"],
    fields: [...text("subject", "Degree or subject", "學位或科系", "e.g. BA in English", "例如：英文系學士"), ...text("school", "School", "學校", "", ""), ...years],
  },
  {
    key: "languages", title: ["Languages", "語言"], add: ["Add a language", "新增語言"], needs: ["name"],
    help: ["Languages you can speak with families.", "你能和家庭溝通的語言。"],
    fields: [...text("name", "Language", "語言", "English", "英文", 60), { key: "level", label: ["Level", "程度"], kind: "level" }],
  },
  {
    key: "testimonials", title: ["Testimonials", "家長推薦"], add: ["Add a testimonial", "新增推薦"], needs: ["quote", "author"],
    help: ["Real words from a parent. It shows only if they gave permission and Artecks approves it. Please don't write a child's name.",
      "請填寫家長真正說過的話。家長同意並經 Artecks 核准後才會顯示。請不要寫孩子的名字。"],
    fields: [...text("quote", "What they said", "推薦內容", "", "", 600, "long"),
      ...text("author", "Who said it", "誰說的", "e.g. Parent of a 7-year-old", "例如：7 歲孩子的家長", 100),
      { key: "permission_given", label: ["Permission given: the parent said we may show this", "已取得同意：家長同意我們公開這段話"], kind: "check" }],
  },
];

const EMPTY: Details = { achievements: [], experience: [], education: [], languages: [], testimonials: [] };
const LEVELS: [string, string, string][] = [["", "Not set", "未填寫"], ["native", "Native", "母語"], ["fluent", "Fluent", "流利"], ["conversational", "Conversational", "日常會話"], ["basic", "Basic", "基礎"]];
const box = "mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#C49A4A]";
const filled = (r: Row, key: string) => !!(String(r[key] ?? "").trim() || String(r[`${key}_zh`] ?? "").trim());

export default function DetailsCard({ zh }: { zh: boolean }) {
  const [data, setData] = useState<Details | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const L = (x: Bi) => x[zh ? 1 : 0];

  useEffect(() => {
    fetch("/api/coach/me/details", { headers: authHeaders(), cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setData({ ...EMPTY, ...d }))
      .catch(() => setFailed(true));   // never show empty boxes here: saving them would wipe the real text
  }, []);

  if (failed) {
    return <p className="rounded-3xl bg-white border border-gray-200 p-5 text-sm text-gray-600">
      {zh ? "無法載入你的經歷與成就，請重新整理頁面。" : "Couldn't load your experience and achievements. Please refresh the page."}</p>;
  }
  if (!data) return <Loader2 className="animate-spin text-gray-300" />;

  const change = (key: Section, rows: Row[]) => { setData({ ...data, [key]: rows }); setMsg(null); };

  async function save() {
    if (!data) return;
    for (const s of SECTIONS) {
      if (data[s.key].some((r) => s.needs.some((k) => !filled(r, k)))) {
        return setMsg({ ok: false, text: zh ? `「${s.title[1]}」有一項沒填完，請填寫或刪除。` : `One entry under ${s.title[0]} isn't finished. Fill it in or remove it.` });
      }
    }
    const texts = SECTIONS.flatMap((s) => data[s.key].flatMap((r) => Object.values(r).filter((v): v is string => typeof v === "string")));
    const blocked = contactError(texts, zh);
    if (blocked) return setMsg({ ok: false, text: blocked });
    setBusy(true); setMsg(null);
    const r = await fetch("/api/coach/me/details", {
      method: "PUT", headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify(data),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      setData({ ...EMPTY, ...(await r.json()) });
      return setMsg({ ok: true, text: zh ? "已儲存。" : "Saved." });
    }
    const why = r?.status === 400 ? await r.text() : "";
    setMsg({ ok: false, text: why.includes("contact details") ? CONTACT_ERROR[zh ? "zh" : "en"]
      : zh ? "無法儲存。請檢查年份（例如 2021），再試一次。" : "Couldn't save. Check the years (e.g. 2021) and try again." });
  }

  return (
    <section className="rounded-3xl bg-white border border-gray-200 p-5 flex flex-col gap-6" aria-labelledby="details-title">
      <div>
        <h2 id="details-title" className="text-lg font-black text-[#13223F]">{zh ? "經歷、成就與推薦" : "Experience, achievements and testimonials"}</h2>
        <p className="mt-1 text-sm text-gray-600">
          {zh ? "顯示在你的公開頁面。請盡量填寫英文和中文；只填一種時，兩種語言都會顯示那一種。沒填的部分不會顯示。"
            : "Shown on your public page. Fill in English and Chinese if you can; if you fill in one, both languages show it. Empty parts stay hidden."}
        </p>
      </div>
      {SECTIONS.map((s) => {
        const rows = data[s.key];
        const set = (i: number, key: string, v: Row[string]) => change(s.key, rows.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
        return (
          <fieldset key={s.key} className="min-w-0 border-t border-gray-100 pt-5">
            <legend className="sr-only">{L(s.title)}</legend>
            <p className="font-black text-[#13223F]" aria-hidden>{L(s.title)}</p>
            <p className="mt-0.5 text-xs text-gray-500">{L(s.help)}</p>
            <ul className="mt-3 flex flex-col gap-3">
              {rows.map((r, i) => (
                <li key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[#F6F4EF] p-4">
                  {s.fields.map((f) => {
                    const id = `${s.key}-${i}-${f.key}`;
                    if (f.kind === "check") {
                      return (
                        <label key={f.key} className="sm:col-span-2 flex items-start gap-2.5 text-sm font-semibold text-[#13223F]">
                          <input type="checkbox" checked={!!r[f.key]} onChange={(e) => set(i, f.key, e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#13223F]" /> {L(f.label)}
                        </label>
                      );
                    }
                    return (
                      <label key={f.key} htmlFor={id} className="text-xs font-semibold text-gray-600">{L(f.label)}
                        {f.kind === "level" ? (
                          <select id={id} value={String(r[f.key] ?? "")} onChange={(e) => set(i, f.key, e.target.value)} className={box}>
                            {LEVELS.map(([v, en, z]) => <option key={v} value={v}>{zh ? z : en}</option>)}
                          </select>
                        ) : f.kind === "long" ? (
                          <textarea id={id} rows={3} maxLength={f.max} value={String(r[f.key] ?? "")} onChange={(e) => set(i, f.key, e.target.value)} className={box} />
                        ) : f.kind === "year" ? (
                          <input id={id} inputMode="numeric" maxLength={4} placeholder={f.key === "end_year" && r.is_current ? "" : "2021"} value={String(r[f.key] ?? "")} disabled={f.key === "end_year" && !!r.is_current}
                            onChange={(e) => { const n = e.target.value.replace(/\D/g, ""); set(i, f.key, n ? Number(n) : null); }} className={`${box} disabled:bg-gray-100`} />
                        ) : (
                          <input id={id} maxLength={f.max} placeholder={f.hint} value={String(r[f.key] ?? "")} onChange={(e) => set(i, f.key, e.target.value)} className={box} />
                        )}
                      </label>
                    );
                  })}
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-4 text-xs font-bold">
                    {s.key === "testimonials" && (
                      <span className={r.approved && r.permission_given ? "text-emerald-700" : "text-[#A07C34]"}>
                        {!r.permission_given ? (zh ? "不會顯示：尚未取得同意" : "Hidden: no permission yet")
                          : r.approved ? (zh ? "已核准，顯示中（修改內容後需重新核准）" : "Approved and showing (a change needs approval again)")
                            : (zh ? "等待 Artecks 核准" : "Waiting for Artecks to approve")}
                      </span>
                    )}
                    <span className="ml-auto flex gap-4">
                      {i > 0 && (
                        <button type="button" className="inline-flex items-center gap-1 py-1 text-[#13223F]"
                          onClick={() => change(s.key, rows.map((x, j) => (j === i - 1 ? rows[i] : j === i ? rows[i - 1] : x)))}>
                          <ArrowUp size={14} aria-hidden /> {zh ? "上移" : "Move up"}
                        </button>
                      )}
                      <button type="button" className="inline-flex items-center gap-1 py-1 text-red-600" onClick={() => change(s.key, rows.filter((_, j) => j !== i))}>
                        <Trash2 size={14} aria-hidden /> {zh ? "刪除" : "Remove"}
                      </button>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            {rows.length < 12 && (
              <button type="button" onClick={() => change(s.key, [...rows, {}])}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#E7C98A] bg-[#FBF5E8] px-4 py-2 text-sm font-bold text-[#13223F]">
                <Plus size={15} aria-hidden /> {L(s.add)}
              </button>
            )}
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
        <button type="button" onClick={save} disabled={busy} className="rounded-xl bg-[#13223F] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
          {busy ? "…" : zh ? "儲存經歷與推薦" : "Save these details"}
        </button>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm font-semibold ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
      </div>
    </section>
  );
}
