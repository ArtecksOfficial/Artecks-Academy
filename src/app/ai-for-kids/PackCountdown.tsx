"use client";
// Days, hours, minutes and seconds left to claim the AI Starter Pack.

import { useEffect, useState } from "react";
import { dayLabel, lastDay, timeLeft } from "@/lib/countdown";

export default function PackCountdown({ zh, end, startsOn, onEnd }: { zh: boolean; end: string; startsOn?: string | null; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const left = timeLeft(end, now);
  const over = left === null;
  useEffect(() => {
    if (over) { onEnd(); return; }
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [over, onEnd]);
  if (!left) return null;

  const day = lastDay(end, zh);
  const start = startsOn ? dayLabel(new Date(`${startsOn}T00:00:00+08:00`), zh) : "";
  const parts: [number, string][] = [
    [left.days, zh ? "天" : left.days === 1 ? "day" : "days"], [left.hours, zh ? "時" : "hrs"],
    [left.minutes, zh ? "分" : "min"], [left.seconds, zh ? "秒" : "sec"],
  ];
  return (
    <div className="mt-4 rounded-2xl border-2 border-[#13223F] px-3 py-3 text-center text-[#13223F]">
      <p className="text-sm font-black">
        {zh ? `請於 ${day}前領取` : `Claim by ${day}`}
        {start && <span className="font-semibold">{zh ? `，課程 ${start}起開始` : `. Lessons start from ${start}`}</span>}
      </p>
      {/* Hidden from screen readers: they get the date above instead of a number that changes every second. */}
      <div aria-hidden="true" className="mx-auto mt-2 grid max-w-xs grid-cols-4 gap-2">
        {parts.map(([n, label]) => (
          <div key={label}>
            <span className="block text-2xl font-black tabular-nums leading-tight">{String(n).padStart(2, "0")}</span>
            <span className="block text-xs font-bold">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
