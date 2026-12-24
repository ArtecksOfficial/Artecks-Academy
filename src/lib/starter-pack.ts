// AI Starter Pack: the first AI lesson plus the workbook at one price. Reaching `coins`
// unlocks it; the coins are kept, not spent. Once per child. The parent claims it with the child's
// English level (that and the age decide the workbook), then picks a time: right away while we have that
// workbook, otherwise once it arrives. The server decides the price, who can use it and whether
// it is on (apps/academy/starter_pack.py).
import { authHeaders } from "@/lib/auth-client";
import { packPlace } from "@/lib/pack-link";

/** unlocked: can claim. claimed: we are getting the workbook. ready: can pick a time. used: booked. */
export type PackStatus = "unlocked" | "claimed" | "ready" | "locked" | "used" | "age";
export interface PackKid { id: number; name: string; age: number; coins: number; status: PackStatus; price_twd: number }
/** full_price_twd: what a child without enough coins pays (null: coins only). */
export interface PackOffer { price_twd: number; coins: number; ages: [number, number]; full_price_twd?: number | null;
  /** When claims close (null: no last day), whether they are open, and the day lessons start. */
  claims_end?: string | null; claims_open?: boolean; starts_on?: string | null }
/** The pack a private LINE link is for. Enough to show the deal, not to book it. */
export interface SharedPack { id: number; name: string; price_twd: number; status: PackStatus }
/** The signed-in parent's name and phone from their last booking, to fill in the form. */
export interface PackContact { name: string; phone: string }
export interface Pack { offer: PackOffer; kids: PackKid[]; shared: SharedPack | null; me: PackContact | null }

async function request(init: RequestInit, query = ""): Promise<Pack | null> {
  try {
    const r = await fetch(`/api/starter-pack${query}`, init);
    const d = r.ok ? await r.json() : null;
    return d?.offer ? { offer: d.offer, kids: Array.isArray(d.kids) ? d.kids : [], shared: d.shared ?? null, me: d.me ?? null } : null;
  } catch { return null; }
}

/** null while there is no offer (or it can't be loaded). `kids` is empty for guests; `code` (from the LINE link) fills `shared`. */
export const loadPack = (code = "") => request({ headers: authHeaders() }, code ? `?code=${encodeURIComponent(code)}` : "");

/** Claims the pack for one child. Returns the updated list, or null if it didn't work. */
export type English = "beginner" | "ok" | "strong";

/** full: the child hasn't reached the coins and the parent pays the full price. */
export const claimPack = (kid: PackKid, english: English, full = false) => request({
  method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify({ student: kid.id, english, full }),
});

export const packBookUrl = (kid: PackKid) => packPlace({ pack: kid.id });

/** A child who claimed in time keeps the pack after claims close. */
export const hasClaimed = (k: PackKid) => k.status === "claimed" || k.status === "ready" || k.status === "used";

/** The child to talk about in a banner: something to do now first, then the one closest to unlocking it. */
export function packKid(kids: PackKid[]): PackKid | null {
  const first: Partial<Record<PackStatus, number>> = { ready: 3e9, unlocked: 2e9, claimed: 1e9 };
  const rank = (k: PackKid) => (first[k.status] ?? 0) + k.coins;
  return kids.filter((k) => k.status !== "used" && k.status !== "age").sort((a, b) => rank(b) - rank(a))[0] ?? null;
}
