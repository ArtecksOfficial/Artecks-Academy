// ─── Coach trust stats (Dec 2026) ─────────────────────────────────────────────
// Counted by Django from real lessons (apps/academy/coach_stats.py), never typed in.
// Any stat that is 0 / empty is hidden, and the lesson / student counts stay hidden until a
// coach has taught MIN_LESSONS_SHOWN lessons: "1 lesson taught" reads as "untested", not "trusted".

export interface CoachStats {
  lessons_taught: number;
  students_taught: number;
  teaching_since: string | null;   // "YYYY-MM"
  from_price_twd: number | null;
  next_open?: string | null;       // ISO start of the first open slot (list endpoint only)
}

const TZ = "Asia/Taipei";

/** Lesson and student counts show only from this many lessons taught on Artecks. */
export const MIN_LESSONS_SHOWN = 10;

/** Short trust lines for a card or profile, in display order; zero / missing ones are left out. */
export function statLines(s: CoachStats | undefined, zh: boolean): string[] {
  if (!s) return [];
  const out: string[] = [];
  const showCounts = s.lessons_taught >= MIN_LESSONS_SHOWN;
  if (showCounts) {
    out.push(zh ? `在 Artecks 教過 ${s.lessons_taught.toLocaleString()} 堂課`
      : `${s.lessons_taught.toLocaleString()} lesson${s.lessons_taught === 1 ? "" : "s"} taught on Artecks`);
  }
  if (showCounts && s.students_taught > 0) {
    out.push(zh ? `教過 ${s.students_taught.toLocaleString()} 位學生`
      : `${s.students_taught.toLocaleString()} student${s.students_taught === 1 ? "" : "s"} taught`);
  }
  if (s.teaching_since) {
    const [y, m] = s.teaching_since.split("-").map(Number);
    if (y && m) {
      out.push(zh ? `${y} 年 ${m} 月起在 Artecks 授課`
        : `Teaching on Artecks since ${new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
          .format(new Date(Date.UTC(y, m - 1, 1)))}`);
    }
  }
  return out;
}

export function fromPriceLabel(price: number | null | undefined, zh: boolean): string | null {
  if (!price) return null;
  return zh ? `每堂 NT$${price.toLocaleString()} 起` : `from NT$${price.toLocaleString()} / lesson`;
}

/** "Next open: Wed, Dec 17, 4:00 PM" from an ISO time; null when there's nothing in the window. */
export function nextOpenLabel(iso: string | null | undefined, zh: boolean): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const when = new Intl.DateTimeFormat(zh ? "zh-TW" : "en-US", {
    weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ,
  }).format(d);
  return zh ? `最近可預約：${when}` : `Next open: ${when}`;
}

/** Subjects typed as free text ("Chess, AI for kids", "西洋棋、英文") → trimmed, de-duplicated chips. */
export function subjectChips(text: string | undefined | null): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of (text || "").split(/[,，、/]/)) {
    const v = x.trim();
    if (v && !seen.has(v.toLowerCase())) { seen.add(v.toLowerCase()); out.push(v); }
  }
  return out;
}
