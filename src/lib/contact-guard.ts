// ─── No contact details on coach pages or in parent messages (Dec 2026) ──────
// All booking and payment goes through Artecks. Mirrors Django's
// apps/academy/contact_guard.py (the backend check is the one that counts); this
// one just gives a friendly error before sending.

export const CONTACT_ERROR = {
  en: "Please remove contact details (phone numbers, emails, LINE IDs, links or “add me”). All lessons are booked and paid through Artecks.",
  zh: "請刪除聯絡方式（電話、Email、LINE ID、網址或「加我」）。所有課程都透過 Artecks 預約與付款。",
};

const PATTERNS: [string, RegExp][] = [
  ["email", /[\w.+-]+\s*(?:@|\(at\)|\[at\])\s*[\w-]+(?:\.[\w-]+)+/gi],
  ["url", /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|net|org|tw|io|me|co|cc|ly|gl|app|page|link)\b/gi],
  ["phone", /(?:\+\s*\d{1,3}[\s-]*)?(?:\(?0\d{1,3}\)?[\s-]*)?\d{3,4}[\s-]*\d{3,4}(?!\d)/g],
  ["phone", /\d(?:[\s.-]?\d){8,}/g],
  ["line_id", /\bline\s*(?:id)?\s*[:：=]|\bline\s*id\b|\bline\s*@/gi],
  ["handle", /(?<![\w.])@[a-z0-9._-]{3,}/gi],
  ["social", /\b(?:whats\s*app|wechat|we\s*chat|telegram|instagram|insta|facebook|messenger|kakao|skype|discord)\b|\b(?:ig|fb)\s*[:：]/gi],
  ["add_me", /\b(?:add|message|text|call|dm|contact|email|reach)\s+me\b|\bmy\s+(?:line|number|phone|email)\b/gi],
  ["add_me", /加\s*(?:我|好友|賴|line|ｌｉｎｅ)|私訊|私聊|微信|賴\s*[:：]|電話\s*[:：]|手機\s*[:：]/gi],
];

const YEAR_RANGE = /^(?:19|20)\d{2}\s*[-–~]\s*(?:19|20)\d{2}$/;

/** The kind of contact detail found ("phone", "email", …), or null. */
export function findContact(text: string): string | null {
  const t = (text || "").normalize("NFKC");
  for (const [kind, re] of PATTERNS) {
    for (const m of t.matchAll(re)) {
      const hit = m[0].trim();
      if (kind === "phone" && (hit.replace(/\D/g, "").length < 8 || YEAR_RANGE.test(hit))) continue;
      return kind;
    }
  }
  return null;
}

/** The bilingual-site error for the first text that has contact details, else null. */
export function contactError(texts: string[], zh: boolean): string | null {
  return texts.some((t) => findContact(t)) ? (zh ? CONTACT_ERROR.zh : CONTACT_ERROR.en) : null;
}
