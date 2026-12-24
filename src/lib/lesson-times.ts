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
