// The time left until a deadline, for the AI Starter Pack. The server decides the deadline and enforces it.
export interface TimeLeft { days: number; hours: number; minutes: number; seconds: number }

/** null once the deadline has passed (or isn't a date). */
export function timeLeft(end: string, now: number): TimeLeft | null {
  const s = Math.ceil((Date.parse(end) - now) / 1000);
  if (!(s > 0)) return null;
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}

/** The last full day before `end` in Taiwan: "2027-01-11T00:00:00+08:00" is "January 10" / "1/10（日）". */
export function lastDay(end: string, zh: boolean): string {
  return dayLabel(new Date(Date.parse(end) - 1000), zh);
}

export function dayLabel(d: Date, zh: boolean): string {
  const part = (o: Intl.DateTimeFormatOptions, l = "en-US") => new Intl.DateTimeFormat(l, { timeZone: "Asia/Taipei", ...o }).format(d);
  return zh ? `${part({ month: "numeric" })}/${part({ day: "numeric" })}（${part({ weekday: "narrow" }, "zh-TW")}）` : part({ month: "long", day: "numeric" });
}
