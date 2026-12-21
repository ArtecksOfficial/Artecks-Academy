// AI Starter Pack: the first AI lesson plus the workbook at one price. Reaching `coins`
// unlocks it; the coins are kept, not spent. Once per child. The parent claims it, we get the
// workbook, then they pick a time. The server decides the price, who can use it and whether
// it is on (apps/academy/starter_pack.py).
import { authHeaders } from "@/lib/auth-client";

/** unlocked: can claim. claimed: we are getting the workbook. ready: can pick a time. used: booked. */
export type PackStatus = "unlocked" | "claimed" | "ready" | "locked" | "used" | "age";
export interface PackKid { id: number; name: string; age: number; coins: number; status: PackStatus; price_twd: number }
export interface PackOffer { price_twd: number; coins: number; ages: [number, number] }
export interface Pack { offer: PackOffer; kids: PackKid[] }

async function request(init: RequestInit): Promise<Pack | null> {
  try {
    const r = await fetch("/api/starter-pack", init);
    const d = r.ok ? await r.json() : null;
    return d?.offer ? { offer: d.offer, kids: Array.isArray(d.kids) ? d.kids : [] } : null;
  } catch { return null; }
}

/** null while there is no offer (or it can't be loaded). `kids` is empty for guests. */
export const loadPack = () => request({ headers: authHeaders() });

/** Claims the pack for one child. Returns the updated list, or null if it didn't work. */
export const claimPack = (kid: PackKid) => request({
  method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify({ student: kid.id }),
});

export const packBookUrl = (kid: PackKid) => `/book?subject=ai_for_kids&pack=${kid.id}`;

/** The child to talk about in a banner: something to do now first, then the one closest to unlocking it. */
export function packKid(kids: PackKid[]): PackKid | null {
  const first: Partial<Record<PackStatus, number>> = { ready: 3e9, unlocked: 2e9, claimed: 1e9 };
  const rank = (k: PackKid) => (first[k.status] ?? 0) + k.coins;
  return kids.filter((k) => k.status !== "used" && k.status !== "age").sort((a, b) => rank(b) - rank(a))[0] ?? null;
}
