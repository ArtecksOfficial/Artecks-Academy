// ─── What a coach's page says about them (Dec 2026) ──────────────────────────
// Typed by the coach (dashboard → Profile) or by Artecks (admin), in English and Chinese.
// Served by Django: apps/academy/coach_profile.py and coach_ratings.py.

export interface Achievement { text: string; text_zh: string }
export interface Experience {
  role: string; role_zh: string; place: string; place_zh: string;
  start_year: number | null; end_year: number | null; is_current: boolean;
}
export interface Education {
  subject: string; subject_zh: string; school: string; school_zh: string;
  start_year: number | null; end_year: number | null;
}
export interface SpokenLanguage { name: string; name_zh: string; level: "" | "native" | "fluent" | "conversational" | "basic" }
export interface Testimonial { quote: string; quote_zh: string; author: string; author_zh: string }

export interface CoachProfileDetails {
  achievements: Achievement[];
  experience: Experience[];
  education: Education[];
  languages: SpokenLanguage[];
  testimonials: Testimonial[];   // only the ones with permission AND Artecks' approval
}

/** Real parent ratings from paid lessons. `average` is null until there are enough of them. */
export interface CoachRatings {
  count: number;
  average: number | null;
  comments: { rating: number; comment: string }[];
}

export const MAX_HIGHLIGHTS = 3;

/** The text in the reader's language, or the other one when only that was filled in. */
export function pick(en: string | undefined, zhText: string | undefined, zh: boolean): string {
  const a = (en || "").trim(), b = (zhText || "").trim();
  return zh ? b || a : a || b;
}

export function yearsLabel(x: { start_year: number | null; end_year: number | null; is_current?: boolean }, zh: boolean): string {
  const { start_year: a, end_year: b } = x;
  if (x.is_current) return a ? (zh ? `${a} – 現在` : `${a} – now`) : (zh ? "目前" : "Now");
  if (a && b) return a === b ? String(a) : `${a} – ${b}`;
  if (a) return zh ? `${a} 年起` : `From ${a}`;
  return b ? String(b) : "";
}

const LEVELS = {
  native: ["Native", "母語"], fluent: ["Fluent", "流利"],
  conversational: ["Conversational", "日常會話"], basic: ["Basic", "基礎"],
} as const;

export const levelLabel = (level: SpokenLanguage["level"], zh: boolean): string => (level ? LEVELS[level][zh ? 1 : 0] : "");

/** A coach writes one bio, often English paragraphs and then Chinese ones. With both, show the reader's language only. */
export function bioFor(bio: string | undefined, zh: boolean): string {
  const parts = (bio || "").split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
  const isZh = (p: string) => (p.match(/[\u3400-\u9fff]/g)?.length ?? 0) > (p.match(/[a-z]+/gi)?.length ?? 0);
  const mine = parts.filter((p) => isZh(p) === zh);
  return (mine.length > 0 ? mine : parts).join("\n\n");
}
