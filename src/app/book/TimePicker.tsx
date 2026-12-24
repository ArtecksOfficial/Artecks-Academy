"use client";
// Pick a day on a small calendar, then a time beside it (below it on a phone). Dec 24 2026: replaced a
// row of days that had to be scrolled sideways, where parents couldn't see which days were free.
import { ArrowDown, Check } from "lucide-react";
import { useMemo } from "react";
import { calendarWeeks, dayParts, tpeDayKey, type DayTime } from "@/lib/lesson-times";

const TPE = "Asia/Taipei";
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: TPE, hour: "2-digit", minute: "2-digit" });
const dayName = (key: string, zh: boolean, style: "short" | "long") =>
  new Date(`${key}T12:00:00+08:00`).toLocaleDateString(zh ? "zh-TW" : "en-US", { timeZone: TPE, weekday: style, month: style, day: "numeric" });
const PARTS = {
  morning: { en: "Morning", zh: "上午" },
  afternoon: { en: "Afternoon", zh: "下午" },
  evening: { en: "Evening", zh: "傍晚" },
};

export default function TimePicker({ days, day, slot, zh, summary, onDay, onSlot, onContinue }: {
  days: Map<string, DayTime[]>;
  day: string;
  slot: string;
  zh: boolean;
  /** "Issac · NT$ 1,200", shown beside the picked time. */
  summary: string;
  onDay: (key: string) => void;
  onSlot: (start: string) => void;
  onContinue: () => void;
}) {
  const today = tpeDayKey(new Date().toISOString());
  const keys = useMemo(() => [...days.keys()], [days]);
  const weeks = useMemo(() => calendarWeeks(today, keys[keys.length - 1] ?? today), [today, keys]);
  const openIn = (k: string) => (days.get(k) ?? []).filter((t) => !t.taken);
  const soonest = keys.flatMap(openIn)[0];
  const picked = (days.get(day) ?? []).find((t) => t.start === slot);
  const heads = zh ? ["一", "二", "三", "四", "五", "六", "日"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <div>
      {soonest && soonest.start !== slot && (
        <button type="button" onClick={() => { onDay(tpeDayKey(soonest.start)); onSlot(soonest.start); }}
          className="mb-4 min-h-11 rounded-xl bg-[#FBF5E8] px-4 py-2 text-left text-sm text-[#13223F] hover:bg-[#F6EBD2] transition-colors">
          {zh ? "最快可以上課：" : "Soonest: "}
          <span className="font-bold underline underline-offset-2">{dayName(tpeDayKey(soonest.start), zh, "short")} {time(soonest.start)}</span>
        </button>
      )}

      <div className="grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-8">
        {/* Days */}
        <div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-gray-500" aria-hidden="true">
            {heads.map((h) => <span key={h} className="pb-1">{h}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {weeks.flat().map((k) => {
              const n = openIn(k).length;
              const chess = !n && days.has(k);
              const [, m, d] = k.split("-").map(Number);
              const num = d === 1 || k === weeks[0][0] ? `${m}/${d}` : String(d);
              if (!days.has(k)) {
                return <span key={k} aria-hidden="true" className="flex h-14 flex-col items-center justify-center text-sm text-gray-300">{num}</span>;
              }
              const on = k === day;
              return (
                <button key={k} type="button" onClick={() => onDay(k)} aria-pressed={on}
                  aria-label={`${dayName(k, zh, "long")}${zh ? "，" : ", "}${n ? (zh ? `${n} 個時段可選` : `${n} open ${n === 1 ? "time" : "times"}`) : (zh ? "已排西洋棋課" : "taken for chess")}`}
                  className={`flex h-14 flex-col items-center justify-center rounded-xl border text-sm font-bold transition-colors ${
                    on ? "border-[#13223F] bg-[#13223F] text-white"
                      : chess ? "border-transparent bg-gray-100 text-gray-500 hover:bg-gray-200"
                        : "border-[#E7C98A] bg-white text-[#13223F] hover:bg-[#FBF5E8]"}`}>
                  {num}
                  <span className={`text-[11px] font-semibold leading-tight ${on ? "text-[#E7C98A]" : chess ? "text-gray-500" : "text-[#8A6A2C]"}`}>
                    {n ? (zh ? `${n} 個` : `${n} open`) : (zh ? "棋課" : "Chess")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Times */}
        <div aria-live="polite">
          <h3 className="text-base font-black text-[#13223F]">{day ? dayName(day, zh, "long") : ""}</h3>
          {dayParts(days.get(day) ?? []).map(({ part, times }) => (
            <div key={part} className="mt-3">
              <p className="mb-1.5 text-xs font-semibold text-gray-500">{PARTS[part][zh ? "zh" : "en"]}</p>
              <div className="flex flex-col gap-2">
                {times.map((t) => {
                  const range = `${time(t.start)} – ${time(t.end)}`;
                  if (t.taken) {
                    return (
                      <div key={`taken-${t.start}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-gray-100 px-4 py-2 text-sm text-gray-500">
                        <span className="font-semibold line-through">{range}</span>
                        <span className="text-xs font-semibold">{zh ? "已排西洋棋課" : "Taken for chess"}</span>
                      </div>
                    );
                  }
                  const on = t.start === slot;
                  return (
                    <button key={t.start} type="button" onClick={() => onSlot(t.start)} aria-pressed={on}
                      className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-2 text-base font-bold transition-colors ${
                        on ? "border-[#13223F] bg-[#13223F] text-white" : "border-[#E7C98A] bg-white text-[#13223F] hover:bg-[#FBF5E8]"}`}>
                      {range}
                      {on && <Check size={18} className="text-[#E7C98A]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {picked && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FBF5E8] px-4 py-3">
          <p className="text-sm text-[#13223F]">
            <span className="block font-black">{dayName(day, zh, "short")} {time(picked.start)} – {time(picked.end)}</span>
            {summary}
          </p>
          <button type="button" onClick={onContinue}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#13223F] px-5 sm:w-auto text-sm font-bold text-white hover:bg-[#1C3157] transition-colors">
            {zh ? "填寫資料" : "Add your details"} <ArrowDown size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
