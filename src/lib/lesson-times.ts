// The times on /book, by Taipei day: ones a parent can pick, plus the coach's chess lessons when the
// page is about another subject ("Taken for chess", Dec 24 2026). The server sends only the times of
// chess lessons, never who they are with.
export interface OpenTime { start: string; end: string; price_twd?: number }
export interface TakenTime { start: string; end: string }
export interface DayTime extends OpenTime { taken: boolean }

export function tpeDayKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" }); // YYYY-MM-DD
}

/** Days in order, each with its times in order. Taken times can't be picked. */
export function timesByDay(open: OpenTime[], taken: TakenTime[] = []): Map<string, DayTime[]> {
  const all: DayTime[] = [
    ...open.map((s) => ({ ...s, taken: false })),
    ...taken.map((s) => ({ start: s.start, end: s.end, taken: true })),
  ].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const m = new Map<string, DayTime[]>();
  for (const s of all) {
    const k = tpeDayKey(s.start);
    m.set(k, [...(m.get(k) ?? []), s]);
  }
  return m;
}

const addDays = (key: string, n: number) => new Date(Date.parse(`${key}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Whole weeks, Monday first, from the week of `from` to the week of `to`: the little calendar on /book. */
export function calendarWeeks(from: string, to: string): string[][] {
  const mondayOf = (k: string) => addDays(k, -((new Date(`${k}T00:00:00Z`).getUTCDay() + 6) % 7));
  const weeks: string[][] = [];
  for (let m = mondayOf(from); m <= to; m = addDays(m, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(m, i)));
  return weeks;
}

export type DayPart = "morning" | "afternoon" | "evening";

/** A day's times as morning (before 12:00), afternoon and evening (from 17:00), empty parts left out. */
export function dayParts(times: DayTime[]): { part: DayPart; times: DayTime[] }[] {
  const hour = (iso: string) => Number(new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Taipei", hour: "2-digit" }).slice(0, 2));
  const partOf = (t: DayTime): DayPart => (hour(t.start) < 12 ? "morning" : hour(t.start) < 17 ? "afternoon" : "evening");
  return (["morning", "afternoon", "evening"] as const)
    .map((part) => ({ part, times: times.filter((t) => partOf(t) === part) }))
    .filter((p) => p.times.length > 0);
}
